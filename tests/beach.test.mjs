import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const file = root + "index.html", hex = root + "src/wasm32/beach.hex";
const ZERO = process.env.ZERO ?? "zero";
const zero = (...a) => {
  try { return JSON.parse(execFileSync(ZERO, a, { encoding: "utf8", stdio: "pipe" })); }
  catch (e) { return JSON.parse(e.stdout); }
};
let x;
const frame = async (t) => {
  x ??= (await WebAssembly.instantiate(readFileSync(file))).instance.exports;
  x.f(t);
  return new Uint8Array(x.m.buffer).slice(0, 262144);
};
/** Mean [r, g, b] of a rectangle. */
const mean = (p, x0, y0, x1, y1) => {
  const s = [0, 0, 0];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) s[c] += p[(y * 256 + x) * 4 + c];
  return s.map((v) => v / ((x1 - x0) * (y1 - y0)));
};
const lum = ([r, g, b]) => (r + g + b) / 3;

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

test("a frame is opaque and depends only on t", async () => {
  const a = await frame(100);
  for (let i = 3; i < a.length; i += 4) if (a[i] !== 255) assert.fail(`alpha ${a[i]} at pixel ${i >> 2}`);
  await frame(1500);
  assert.deepEqual(await frame(100), a);
});
