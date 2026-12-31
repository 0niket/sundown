import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import * as model from "./model.mjs";

const root = new URL("..", import.meta.url).pathname;
const file = root + "index.html", hex = root + "src/wasm32/beach.hex";
const ZERO = process.env.ZERO ?? "zero", N = 512;
const zero = (...a) => {
  try { return JSON.parse(execFileSync(ZERO, a, { encoding: "utf8", stdio: "pipe" })); }
  catch (e) { return JSON.parse(e.stdout); }
};
let x;
/** Draw tick t with the machine code. Returns views of its memory: picture, HDR light, clouds, bloom, noise. */
const frame = async (t) => {
  x ??= (await WebAssembly.instantiate(readFileSync(file))).instance.exports;
  x.f(t); const b = x.m.buffer;
  return { out: new Uint8Array(b, 0, N * N * 4), H: new Float32Array(b, 0x100000, N * N * 4), C: new Float32Array(b, 0x900000, N * 258), B: new Float32Array(b, 0x9a0000, 64 * 64 * 4), T: new Float32Array(b, 0x500000, N * N * 4) };
};
const cache = new Map();
/** The same tick from the reference model. */
const wanted = (t) => { if (!cache.has(t)) cache.set(t, model.frame(t)); return cache.get(t); };
/** Share of values that match the model to 1% or 0.004, whichever is looser. Colours skip the unused fourth value. */
const match = (got, want, from = 0, to = want.length, colour = true) => {
  let ok = 0, n = 0, worst = 0, at = -1;
  for (let i = from; i < to; i++) { if (colour && i % 4 === 3) continue; n++; const d = Math.abs(got[i] - want[i]); if (d <= Math.max(0.004, Math.abs(want[i]) * 0.01)) ok++; else if (!(d <= worst)) { worst = d; at = i; } }
  return { share: ok / n, worst, at };
};
const same = (what, r, share = 0.995) => assert.ok(r.share >= share, `${what}: ${(100 * r.share).toFixed(2)}% match the model, worst off by ${r.worst} at ${r.at}`);

test("the page is exactly the hand-written hex, and zero accepts it", () => {
  const bytes = readFileSync(hex, "utf8").split("\n").map((l) => l.replace(/;.*/, "").replace(/^\s*[0-9a-f]+:/, "")).join(" ").trim().split(/\s+/);
  assert.equal(readFileSync(file).toString("hex"), bytes.join(""));
  assert.equal(zero("validate-wasm", "--wasm", file, "--target", "wasm32-browser").code, "valid");
});

test("zero proves loops bounded and memory accesses in bounds", () => {
  const r = zero("verify-wasm-leaf", "--wasm", file, "--target", "wasm32-browser");
  assert.equal(r.code, "verified", r.message);
  assert.equal(r.facts.loops, r.facts.boundedLoops);
});

test("size budget: tests/budget.txt", () => {
  const n = readFileSync(file).length, max = +readFileSync(root + "tests/budget.txt", "utf8");
  assert.ok(n <= max, `${n} bytes, budget ${max}`);
});

test("procedural noise: height, slopes and hollows match the model", async () => {
  const { T } = await frame(0); same("noise texture", match(T, model.texture(), 0, N * N * 4, false), 0.9999);
});

test("sky: clouds, sun, light shafts, dusk and stars match the model", async () => {
  for (const t of [0, 330, 700, 980, 1220]) {
    const g = await frame(t), w = wanted(t);
    same(`cloud thickness at ${t}`, match(g.C, w.C, 0, N * 258, false));
    same(`sky at ${t}`, match(g.H, w.H, 0, N * 200 * 4)); // rows above the boat
  }
});
