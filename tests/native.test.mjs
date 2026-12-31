// The native x86-64 program against the same reference model as the web version.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import * as model from "./model.mjs";

const root = new URL("..", import.meta.url).pathname, exe = root + "sundown", hex = root + "src/x86_64/sundown.hex", N = 512;
const TICKS = [0, 200, 700, 800, 980, 1240, 1290, 1500, 1777, 2047], dir = mkdtempSync(tmpdir() + "/sundown-");
const skip = process.platform !== "linux" || process.arch !== "x64" ? "needs x86-64 Linux" : false;
const got = (name, t, Kind = Float32Array) => { const b = readFileSync(`${dir}/${name}${t}`); return new Kind(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const cache = new Map(), wanted = (t) => { if (!cache.has(t)) cache.set(t, model.frame(t)); return cache.get(t); };
const match = (g, w, from, to, colour = true) => { let ok = 0, n = 0, worst = 0, at = -1; for (let i = from; i < to; i++) { if (colour && i % 4 === 3) continue; n++; const d = Math.abs(g[i] - w[i]); if (d <= Math.max(0.004, Math.abs(w[i]) * 0.01)) ok++; else if (!(d <= worst)) { worst = d; at = i; } } return { share: ok / n, worst, at }; };
const same = (what, r, share) => assert.ok(r.share >= share, `${what}: ${(100 * r.share).toFixed(2)}% match the model, worst off by ${r.worst} at ${r.at}`);
before(() => { if (!skip) execFileSync("python3", [root + "tools/native-frames.py", exe, dir, ...TICKS]); });

test("native: the executable is exactly the hand-written hex, static, and never writable and executable at once", { skip }, () => {
  const bytes = readFileSync(hex, "utf8").split("\n").map((l) => l.replace(/;.*/, "").replace(/^\s*[0-9a-f]+:/, "")).join(" ").trim().split(/\s+/), elf = readFileSync(exe);
  assert.equal(elf.toString("hex"), bytes.join("")); assert.equal(elf.readUInt16LE(18), 62, "x86-64");
  for (let i = 0; i < elf.readUInt16LE(56); i++) { const p = 64 + 56 * i, kind = elf.readUInt32LE(p), flags = elf.readUInt32LE(p + 4); assert.ok(kind === 1 || kind === 0x6474e551, "no loader or libraries"); assert.notEqual(flags & 3, 3); }
  assert.ok(statSync(exe).mode & 0o111, "executable");
});

test("native: noise texture", { skip }, () => same("noise", match(got("T", 0), model.texture(), 0, N * N * 4, false), 0.9999));

test("native: clouds and sky", { skip }, () => {
  for (const t of [0, 200, 700, 980]) { same(`clouds at ${t}`, match(got("C", t), wanted(t).C, 0, N * 258, false), 0.995); same(`sky at ${t}`, match(got("H", t), wanted(t).H, 0, N * 200 * 4), 0.99); }
});

test("native: the 3D show, lettering, boat and lamp", { skip }, () => {
  for (const t of [200, 800, 1240, 1290, 1500, 1777, 2047]) same(`rows 0 to 256 at ${t}`, match(got("H", t), wanted(t).H, 0, N * 257 * 4), 0.985);
});

test("native: sea and beach", { skip }, () => {
  for (const t of TICKS) same(`rows 257 to 511 at ${t}`, match(got("H", t), wanted(t).H, N * 257 * 4, N * N * 4), 0.97);
});

const psnr = (a, b) => { let e = 0; for (let i = 0; i < a.length; i++) e += (a[i] - b[i]) ** 2; return 10 * Math.log10(255 ** 2 / (e / a.length)); };
test("native: bloom, film curve and the finished pictures", { skip }, () => {
  for (const t of TICKS) { same(`bloom at ${t}`, match(got("B", t), wanted(t).B, 0, 64 * 64 * 4), 0.99); const p = psnr(got("out", t, Uint8Array), wanted(t).out); assert.ok(p > 38, `picture at ${t}: PSNR ${p.toFixed(1)} dB`); }
});

test("native: run by the operating system, it streams 1,024 pictures and stops", { skip, timeout: 240000 }, async () => {
  const child = spawn(exe, { stdio: ["ignore", "pipe", "inherit"] }), HEAD = Buffer.from("P7\nWIDTH 512\nHEIGHT 512\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n"), SIZE = HEAD.length + N * N * 4;
  const picture = Buffer.alloc(SIZE); let have = 0, n = 0;
  for await (let chunk of child.stdout) while (chunk.length) { const c = chunk.copy(picture, have); have += c; chunk = chunk.subarray(c); if (have === SIZE) { assert.ok(picture.subarray(0, HEAD.length).equals(HEAD), `header ${n}`); if (TICKS.includes(2 * n)) { const p = psnr(picture.subarray(HEAD.length), wanted(2 * n).out); assert.ok(p > 38, `picture ${n}: PSNR ${p.toFixed(1)} dB`); } n++; have = 0; } }
  assert.equal(n, 1024); assert.equal(have, 0); assert.equal(child.exitCode ?? await new Promise((r) => child.on("exit", r)), 0);
});

const noObjdump = skip || (spawnSync("objdump", ["--version"]).status !== 0 && "needs objdump");
test("native: every line of the source is whole instructions, by an independent decoder", { skip: noObjdump }, () => {
  const lines = readFileSync(hex, "utf8").split("\n"), first = lines.findIndex((l) => l.startsWith("; === start")), at = (l) => parseInt(l, 16);
  const starts = lines.slice(first).filter((l) => /^[0-9a-f]+: /.test(l)).map(at);
  const text = execFileSync("objdump", ["-D", "-b", "binary", "-m", "i386:x86-64", "--insn-width=16", `--start-address=${starts[0]}`, exe], { encoding: "utf8" });
  assert.doesNotMatch(text, /\(bad\)/); const code = new Set([...text.matchAll(/^\s*([0-9a-f]+):\t/gm)].map((m) => at(m[1])));
  assert.deepEqual(starts.filter((s) => !code.has(s)), []); console.log(`${code.size} instructions`);
});
