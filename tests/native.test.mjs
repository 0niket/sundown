// The native x86-64 program against the same reference model as the web version.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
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
