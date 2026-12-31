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

test("3D firecrackers: the exact solution agrees with stepping the forces", () => {
  // Newton's way: 20,000 small steps of v' = -K v - G from the same start. Star 7 of shell 3, half a trail aside.
  const S = { ...model.shell(3, 1280 + 33), age: 0 }, K = 1.6, G = 0.25, WIND = 0.05;
  for (const n of [7, 200, 511]) {
    const p0 = model.star(S, n, 0, 1313), e = 1e-3, p1 = model.star({ ...S, age: e }, n, 0, 1313);
    let p = [p0.x, p0.y, p0.z], v = [(p1.x - p0.x) / e, (p1.y - p0.y) / e, (p1.z - p0.z) / e]; const h = 2 / 20000;
    for (let i = 0; i < 20000; i++) { const f = [-K * (v[0] - WIND), -K * v[1] - G, -K * v[2]]; v = v.map((q, c) => q + f[c] * h); p = p.map((q, c) => q + v[c] * h); }
    const want = model.star({ ...S, age: 2 }, n, 0, 1313);
    assert.ok(Math.hypot(p[0] - want.x, p[1] - want.y, p[2] - want.z) < 0.03, `star ${n}: stepped ${p.map((q) => q.toFixed(3))}, exact ${[want.x, want.y, want.z].map((q) => q.toFixed(3))}`);
  }
});

test("the show: 32,768 stars, thousands in the air at once, spread in depth", () => {
  assert.equal(model.SHELLS * model.STARS, 32768);
  let most = 0, zs = [];
  for (let t = 1280; t < 2048; t += 16) { let n = 0; for (let k = 0; k < model.SHELLS; k++) { const S = model.shell(k, t); if (S && S.age >= 0) { n += model.STARS; if (t === 1600) for (let i = 0; i < 512; i += 8) zs.push(model.star(S, i, 0, t).z); } } most = Math.max(most, n); }
  assert.ok(most > 7000, `${most} at once`); assert.ok(Math.max(...zs) - Math.min(...zs) > 0.8, "depth");
});

test("firecrackers, smoke and flashes in machine code match the model", async () => {
  for (const t of [1240, 1290, 1400, 1777, 2040]) same(`night sky at ${t}`, match((await frame(t)).H, wanted(t).H, 0, N * 165 * 4), 0.99); // rows above the lettering
});

test("HAPPY NEW YEAR comes with the first burst; the boat sails left to right all the while", async () => {
  // Read it back: every dot that is solid all round must glow in the lettering's colour, (206 / 128)^2 in red, and every gap must not.
  const { rows } = model.HAPPY, solid = [], gap = [], glow = (H, i, j) => Math.abs(H[((171 + Math.round(j / 0.48)) * N + 60 + Math.round(i / 0.48)) * 4] - (206 / 128) ** 2) < 0.02;
  for (let j = 1; j < rows.length - 1; j++) for (let i = 1; i < 189; i++) { let n = 0; for (let k = 0; k < 9; k++) n += rows[j + (k / 3 | 0) - 1][i + k % 3 - 1] === "#"; if (n === 9) solid.push([i, j]); if (n === 0) gap.push([i, j]); }
  const early = (await frame(1279)).H; assert.ok(solid.every(([i, j]) => !glow(early, i, j)), "too early");
  for (const t of [1280, 1600, 2047]) { const { H } = await frame(t); assert.ok(solid.length > 100 && solid.every(([i, j]) => glow(H, i, j)) && !gap.some(([i, j]) => glow(H, i, j)), `lettering at ${t}`); }
  // Darkest column near the horizon, in daylight: the hull
  let last = -1; for (let t = 300; t < 900; t += 60) { const { H } = await frame(t); let best = 1e9, at = 0; for (let px = 20; px < 492; px++) { let v = 0; for (let y = 246; y < 254; y++) for (let d = -16; d < 17; d++) v += H[(y * N + px + d) * 4]; if (v < best) { best = v; at = px; } } assert.ok(at > last + 8, `hull at ${at} after ${last}`); last = at; }
});

test("lettering, boat and lamp match the model", async () => {
  for (const t of [100, 800, 1280, 1900, 2047]) same(`rows 165 to 256 at ${t}`, match((await frame(t)).H, wanted(t).H, N * 165 * 4, N * 257 * 4), 0.99);
});

test("the sea: waves, planar reflection, Fresnel, glowing crests and the boat's soft shadow match the model", async () => {
  for (const t of [200, 620, 800, 1350]) same(`rows 257 to 330 at ${t}`, match((await frame(t)).H, wanted(t).H, N * 257 * 4, N * 330 * 4), 0.98); // beyond the foam
});

test("the beach: wet sand, dune shadows, occlusion and foam match the model", async () => {
  for (const t of [200, 700, 960, 1500]) same(`rows 330 to 511 at ${t}`, match((await frame(t)).H, wanted(t).H, N * 330 * 4), 0.98);
});

test("bloom, film curve and the finished picture match the model", async () => {
  for (const t of [0, 560, 800, 1000, 1240, 1300, 1700, 2047]) {
    const g = await frame(t), w = wanted(t); same(`bloom at ${t}`, match(g.B, w.B, 0, 64 * 64 * 4), 0.95); // a spark on the edge of a block may round into the next
    let off = 0, sum = 0; for (let i = 0; i < g.out.length; i++) { const d = Math.abs(g.out[i] - w.out[i]); sum += d * d; if (d > 3) off++; }
    const psnr = 10 * Math.log10(255 * 255 / (sum / g.out.length)); assert.ok(psnr > 38, `picture at ${t}: ${psnr.toFixed(1)} dB from the model, ${off} values off by more than 3`);
  }
});

test("every pixel is opaque, a frame depends only on t, and no t traps", async () => {
  const a = (await frame(1500)).out.slice(); for (let i = 3; i < a.length; i += 4) if (a[i] !== 255) assert.fail(`alpha ${a[i]}`);
  for (const t of [3, -1, -2147483648, 2147483647, 1e9]) await frame(t);
  assert.deepEqual((await frame(1500)).out, a);
});
