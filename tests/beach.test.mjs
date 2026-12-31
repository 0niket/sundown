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

/** The sun: the row of the brightest HDR pixel, and how many sky pixels are white-hot. Call right after frame(). */
const sun = () => {
  let n = 0, top = 0, at = 0;
  for (let y = 0; y < 129; y++) for (let px = 0; px < 256; px++) { const v = hdr(px, y, 0); if (v > 2000) n++; if (v > top) { top = v; at = y; } }
  return { n, y: at };
};
/** Lone pixels much brighter than the pixel to their left. */
const stars = (p) => {
  let n = 0;
  for (let y = 0; y < 100; y++) for (let x = 1; x < 256; x++) { const i = (y * 256 + x) * 4; if (p[i + 1] > p[i - 3] + 60) n++; }
  return n;
};

test("the sun sinks to the horizon", async () => {
  const ys = [];
  for (const t of [0, 200, 400, 600]) { const s = sun(await frame(t)); assert.ok(s.n > 20, `sun missing at ${t}: ${s.n} px`); ys.push(s.y); }
  assert.ok(ys[0] < 50 && ys[3] > 95, `sun path ${ys}`);
  assert.deepEqual([...ys].sort((a, b) => a - b), ys);
  assert.equal(sun(await frame(1100)).n, 0);
});

test("golden day, red dusk, blue night", async () => {
  const day = mean(await frame(300), 200, 100, 256, 127), dusk = mean(await frame(900), 200, 100, 256, 127), night = mean(await frame(1240), 200, 40, 256, 127);
  assert.ok(day[0] > 180 && day[0] > day[1] && day[1] > day[2], `day ${day}`);
  assert.ok(dusk[0] > 1.5 * dusk[1] && lum(dusk) < lum(day) / 1.5, `dusk ${dusk}`);
  assert.ok(night[2] > night[1] && night[1] > night[0] && lum(night) < 50, `night ${night}`);
});

test("stars come out only after dark", async () => {
  assert.equal(stars(await frame(300)), 0);
  const n = stars(await frame(1240));
  assert.ok(n > 15 && n < 200, `${n} stars`);
  assert.ok(lum(mean(await frame(1240), 0, 0, 16, 1)) < 60, "hash streak in the corner");
});

test("the sea mirrors the sky above it, broken up by moving waves", async () => {
  const p = await frame(600), q = await frame(601);
  const path = mean(p, 86, 150, 106, 190), side = mean(p, 200, 150, 220, 190);
  assert.ok(lum(path) > lum(side) + 12, `sun path ${path} vs open sea ${side}`);
  const sky = mean(p, 200, 80, 256, 120), sea = mean(p, 200, 136, 256, 176);
  assert.ok(sea[0] > sea[2] && lum(sea) < lum(sky), `sea ${sea} under sky ${sky}`);
  let moved = 0;
  for (let i = 140 * 1024; i < 180 * 1024; i += 4) if (p[i] !== q[i]) moved++;
  assert.ok(moved > 1500, `only ${moved} sea pixels moved`);
});

test("sand meets the sea at a foam line that laps", async () => {
  const line = async (t) => { // y of the brightest blue step in a column: foam
    const p = await frame(t); let best = 0, at = 0;
    for (let y = 185; y < 230; y++) { const v = p[(y * 256 + 250) * 4 + 2]; if (v > best) { best = v; at = y; } }
    return at;
  };
  const ys = []; for (let t = 300; t < 556; t += 16) ys.push(await line(t));
  const range = Math.max(...ys) - Math.min(...ys);
  assert.ok(range >= 3 && range <= 24, `foam at ${ys}`);
  const day = mean(await frame(300), 0, 235, 256, 256), night = mean(await frame(1240), 0, 235, 256, 256);
  assert.ok(day[0] > day[1] && day[1] > day[2] && lum(day) > 110, `sand ${day}`);
  assert.ok(lum(night) > 14 && lum(night) < 70, `night sand ${night}`);
});

/** Pure black pixels in a band of rows: silhouettes. */
const black = (p, y0, y1) => {
  const s = [];
  for (let i = y0 * 1024; i < y1 * 1024; i += 4) if (p[i] + p[i + 1] + p[i + 2] === 0) s.push([(i >> 2) & 255, i >> 10]);
  return s;
};
const avgX = (s) => s.reduce((a, [x]) => a + x, 0) / s.length;

/** Sky pixels far brighter than the night sky: sparks. Stars are at most 1 in 400. */
const sparks = (p, y0 = 0, y1 = 80) => { let n = 0; for (let i = y0 * 1024; i < y1 * 1024; i += 4) if (p[i] + p[i + 1] + p[i + 2] > 260) n++; return n; };

test("firecrackers only after dark, bursting all through the night", async () => {
  const quiet = sparks(await frame(1240));
  const seen = []; for (let t = 1290; t < 2040; t += 50) seen.push(sparks(await frame(t)));
  assert.ok(quiet < 100, `${quiet} sparks before the show`);
  assert.ok(seen.every((n) => n > quiet + 40), `sparks ${seen}`);
});

test("a burst spreads out, comes in several colours, and shows in the water", async () => {
  const spread = (p) => { let a = 256, b = 0; for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; if (p[i] + p[i + 1] + p[i + 2] > 420) { a = Math.min(a, x); b = Math.max(b, x); } } return b - a; };
  assert.ok(spread(await frame(1360)) > 40);
  const hues = new Set();
  for (let t = 1300; t < 2040; t += 20) { const p = await frame(t); for (let i = 0; i < 131072; i += 4) { const s = [p[i], p[i + 1], p[i + 2]]; if (Math.max(...s) > 200) hues.add(s.map((v) => +(v > 128)).join("")); } }
  assert.ok(hues.size >= 4, `hues ${[...hues]}`);
  let glints = 0; for (let t = 1300; t < 2040; t += 40) glints += sparks(await frame(t), 130, 190);
  assert.ok(glints > 200, `${glints} glints`);
});

test("no t traps, even outside the loop", async () => {
  for (const t of [-1, -2147483648, 2147483647, 2047, 2048, 65535, 1e9]) await frame(t);
  for (let t = 1280; t < 2048; t += 7) await frame(t);
});

test("each burst lights up the sand", async () => {
  for (const t0 of [1280, 1344, 1408, 1920]) {
    const flash = lum(mean(await frame(t0 + 2), 0, 240, 256, 256)), later = lum(mean(await frame(t0 + 60), 0, 240, 256, 256));
    assert.ok(flash > later + 20, `sand ${flash} at the burst, ${later} later`);
  }
});

test("sparks scatter instead of swirling like a pinwheel", async () => {
  // In a pinwheel, the sparks in one ring repeat in the next ring at a fixed twist, so the two rings correlate at some rotation.
  // Measured mean over six bursts: 0.43 for the first, swirling version and 0.25 for j^2 speeds.
  const bg = await frame(1240); let sum = 0;
  for (let b = 10; b < 16; b++) {
    const p = await frame(b * 128 + 44), cx = 64 + ((b * 13524 >> 2) & 127), cy = 39 + ((b * 13524 >> 10) & 31);
    const ring = (r0, r1) => {
      const h = Array(64).fill(0);
      for (let y = 0; y < 80; y++) for (let x = 0; x < 256; x++) { // above the lettering
        const i = (y * 256 + x) * 4, d = Math.hypot(x - cx, y - cy);
        if (d >= r0 && d < r1 && p[i] + p[i + 1] + p[i + 2] > bg[i] + bg[i + 1] + bg[i + 2] + 60) h[Math.floor((Math.atan2(y - cy, x - cx) / Math.PI + 1) * 32) % 64]++;
      }
      const mu = h.reduce((a, v) => a + v) / 64; return h.map((v) => v - mu);
    };
    const A = ring(14, 18), B = ring(19, 23), dot = (l) => A.reduce((a, v, i) => a + v * B[(i + l + 64) % 64], 0);
    const norm = Math.sqrt(A.reduce((a, v) => a + v * v, 0) * B.reduce((a, v) => a + v * v, 0));
    sum += Math.max(...Array.from({ length: 25 }, (_, l) => dot(l - 12))) / norm;
  }
  assert.ok(sum / 6 < 0.35, `ring-to-ring correlation ${(sum / 6).toFixed(2)}`);
});

test("size budget: tests/budget.txt, which only goes down", () => {
  const n = readFileSync(file).length, max = +readFileSync(root + "tests/budget.txt", "utf8");
  assert.ok(n <= max, `${n} bytes, budget ${max}`);
});

test("sparks only ever add light: a dying burst leaves no dark specks", async () => {
  const bg = await frame(1240); // same night sky, no sparks. Rows above the lettering only
  for (let t = 1280; t < 2048; t += 5) { const p = await frame(t); for (let i = 0; i < 82 * 1024; i++) if (p[i] < bg[i]) assert.fail(`t ${t}: ${p[i]} < ${bg[i]} at ${(i >> 2) & 255},${i >> 10}`); }
});

test("the beach is empty: no silhouettes on the sand or in the near water", async () => {
  for (let t = 0; t < 2048; t += 37) { const b = black(await frame(t), 160, 256); assert.ok(b.length < 60, `${b.length} black pixels at t = ${t}`); }
});

/** The boat: pure black pixels just above the horizon. */
const boat = async (t) => black(await frame(t), 98, 129);

test("a fishing boat crosses from left to right, in from one edge and out at the other", async () => {
  assert.ok((await boat(0)).length < 5, "starts off screen");
  assert.ok((await boat(2047)).length < 12, "ends off screen");
  let last = -1;
  for (let t = 260; t <= 1780; t += 80) {
    const b = await boat(t), x = avgX(b);
    assert.ok(b.length > 250 && b.length < 600, `${b.length} px at t = ${t}`);
    assert.ok(x > last + 5, `boat at ${x} after ${last}`); last = x;
  }
  const part = await boat(130); // coming in: only its bow, and nothing wrapped round to the right edge
  assert.ok(part.length > 20 && part.every(([x]) => x < 32), "wraps round the edge");
});

test("the boat passes in front of the setting sun and shows in the water", async () => {
  const x = avgX(await boat(780)); assert.ok(Math.abs(x - 96) < 16, `boat at ${x}, sun at 96`);
  const n = black(await frame(780), 130, 156).length; assert.ok(n > 100, `${n} px of reflection`);
});

test("the boat bobs on the swell, and its hull never lifts off the water", async () => {
  const top = async (t) => Math.min(...(await boat(t)).map(([, y]) => y)), tops = new Set();
  for (let t = 400; t < 1700; t += 16) { tops.add(await top(t)); assert.ok(black(await frame(t), 128, 129).length > 10, `gap under the hull at t = ${t}`); }
  assert.ok(tops.size >= 3 && Math.max(...tops) - Math.min(...tops) <= 5, `mast tops ${[...tops]}`);
});

test("the reflection never wraps round to the far edge", async () => {
  for (let t = 60; t <= 300; t += 12) { const far = black(await frame(t), 130, 160).filter(([x]) => x > 200); assert.equal(far.length, 0, `${far.length} px of boat at the right edge at t = ${t}`); }
  for (let t = 1800; t <= 2040; t += 12) { const far = black(await frame(t), 130, 160).filter(([x]) => x < 56); assert.equal(far.length, 0, `${far.length} px of boat at the left edge at t = ${t}`); }
});

/** The HDR buffer: one unclamped i32 per channel, at byte 0x40000. Call frame(t) first. */
const hdr = (px, py, c) => new Int32Array(x.m.buffer)[65536 + (py * 256 + px) * 4 + c];

test("HDR sky: the sun is stored far beyond display white, and its reflection keeps that energy", async () => {
  await frame(600);
  const core = hdr(96, 105, 0); assert.ok(core > 10000, `sun stored as ${core}`);
  let glint = 0; for (let y = 130; y < 190; y++) for (let px = 60; px < 130; px++) glint = Math.max(glint, hdr(px, y, 0));
  assert.ok(glint > 1000, `brightest glint ${glint}`);
});

test("tone mapping: highlights roll off instead of clipping to a flat disc", async () => {
  const p = await frame(300), levels = new Set(); let flat = 0;
  for (let i = 0; i < 131072; i += 4) { levels.add(p[i + 2]); if (p[i] === 255 && p[i + 1] === 255 && p[i + 2] === 255) flat++; }
  assert.ok(flat < 100, `${flat} pixels clipped to pure white`); // 749 without tone mapping
});

/** The baked noise texture: 256x256 bytes at 0x140000. */
const tex = () => new Uint8Array(x.m.buffer, 0x140000, 65536);
const stats = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)]; };

test("procedural noise: smooth, varied, fractal, and tileable", async () => {
  await frame(0); const n = tex(), step = (d, i0 = 0) => stats(Array.from({ length: 65536 }, (_, i) => Math.abs(n[i] - n[(i + d + i0) & 65535])))[0];
  assert.ok(stats([...n])[1] > 22, "varied");
  assert.ok(step(1) < 6 && step(1) > 0.5 && step(256) < 6, `neighbours differ by ${step(1)}, ${step(256)}`);
  assert.ok(step(4) > 1.5 * step(1) && step(32) > 1.5 * step(4), "detail at several scales");
  const seam = stats(Array.from({ length: 256 }, (_, y) => Math.abs(n[y * 256 + 255] - n[y * 256])))[0], top = stats(Array.from({ length: 256 }, (_, i) => Math.abs(n[65280 + i] - n[i])))[0];
  assert.ok(seam < 12 && top < 12, `seams ${seam}, ${top}`);
  let worst = 0; for (let i = 256; i < 65536; i++) worst = Math.max(worst, Math.abs(n[i] - n[i - 256]));
  assert.ok(worst < 30, `a line in the texture: jump of ${worst}`);
  // Weights that don't sum to one leave a grid: pixels on cell borders would be darker than their neighbours.
  const grid = [0, 0]; for (let y = 0; y < 256; y++) for (let px = 1; px < 255; px++) { const i = y * 256 + px, d = 2 * n[i] - n[i - 1] - n[i + 1]; if (px % 8 === 0 || px % 8 === 7) grid[0] += d / 64; else grid[1] += d / 192; }
  assert.ok(Math.abs(grid[0] - grid[1]) / 256 < 0.4, `grid lines: ${((grid[0] - grid[1]) / 256).toFixed(2)}`);
  const a = [...n], b = a.map((_, i) => n[(65536 - i) & 65535]), [ma, sa] = stats(a), mirror = a.reduce((q, v, i) => q + (v - ma) * (b[i] - ma), 0) / 65536 / sa / sa;
  assert.ok(Math.abs(mirror) < 0.5, `mirror image of itself: ${mirror.toFixed(2)}`);
});

test("clouds drift across the sky", async () => {
  // Away from the sun, a clear sky changes by 1 or 2 per pixel along a row. Clouds have edges.
  const sky = async (t) => { await frame(t); let edges = 0; const v = []; for (let y = 5; y < 95; y++) for (let px = 170; px < 250; px++) { v.push(hdr(px, y, 0)); if (Math.abs(hdr(px, y, 0) - hdr(px + 4, y, 0)) > 20) edges++; } return [edges, v]; };
  const [e, a] = await sky(300), [, b] = await sky(364);
  assert.ok(e > 300, `${e} cloud edge pixels`);
  assert.notDeepEqual(a, b);
});

test("volumetric light: clouds cast shafts that point away from the sun", async () => {
  await frame(560); const sy = 100;
  // The light at a pixel must fall when cloud lies between it and the sun, not only on it.
  let clear = [0, 0], shade = [0, 0]; const n = tex(), cl = (px, py) => Math.max(0, n[(py * 512 + px + 70) & 65535] - 112);
  for (let py = 10; py < 80; py += 2) for (let px = 20; px < 172; px += 2) { if (cl(px, py) > 0) continue; const r = Math.hypot(px - 96, py - sy); if (r < 40 || r > 80) continue; let o = 0; for (let k = 1; k < 16; k++) o += cl(px + ((96 - px) * k >> 4), py + ((sy - py) * k >> 4)); const q = o > 60 ? shade : clear; q[0] += hdr(px, py, 0) * r; q[1]++; }
  assert.ok(shade[1] > 50 && clear[1] > 50, `${shade[1]} shaded and ${clear[1]} clear pixels`);
  assert.ok(shade[0] / shade[1] < 0.9 * clear[0] / clear[1], `behind cloud ${(shade[0] / shade[1]).toFixed(0)}, clear ${(clear[0] / clear[1]).toFixed(0)}`);
});

/** Sea brightness divided by the sky straight above it, mirrored at the horizon (row 128.5). Red channel, no boat. */
const ratio = (px, y) => hdr(px, y, 0) / Math.max(1, hdr(px, 255 - y, 0));
const area = (x0, y0, x1, y1, g) => { const v = []; for (let y = y0; y < y1; y++) for (let px = x0; px < x1; px++) v.push(g(px, y)); return v; };

test("planar reflection: the sea is the sky mirrored, strongest at grazing angles (Fresnel)", async () => {
  await frame(1000); // sun gone, boat near x = 120: use the right side
  const far = area(170, 130, 250, 140, ratio), near = area(170, 178, 250, 190, ratio);
  assert.ok(stats(far)[0] > 0.8 && stats(far)[0] < 1.05, `reflects ${stats(far)[0].toFixed(2)} of the light at the horizon`);
  assert.ok(stats(far)[0] > 1.35 * stats(near)[0], `far ${stats(far)[0].toFixed(2)}, near ${stats(near)[0].toFixed(2)}`);
});

test("roughness map: glassy patches mirror the sky, rough ones scatter it", async () => {
  await frame(1000);
  // How much the reflection jumps between neighbouring pixels, per 16x6 block. Stars are blue at t = 1000, so red is clean.
  const rough = []; for (let y = 136; y < 190; y += 6) for (let px = 160; px < 240; px += 16) rough.push(stats(area(px, y, px + 16, y + 6, (a, b) => Math.abs(hdr(a, b, 0) - hdr(a + 1, b, 0)) / (hdr(a, b, 0) + 4)))[0]);
  rough.sort((a, b) => a - b); const lo = rough[4], hi = rough[rough.length - 5];
  assert.ok(hi > 0.12, `rough patches vary by ${(hi * 100).toFixed(1)}%`);
  assert.ok(hi > 4 * lo, `rough ${(hi * 100).toFixed(1)}%, glassy ${(lo * 100).toFixed(1)}%`);
});

test("subsurface scattering: wave crests between us and the sun glow green from inside", async () => {
  // Green light beyond what the reflection explains, taking red as the measure of reflection.
  const glow = async (x0, x1) => { const v = []; for (const t of [380, 420, 460, 500]) { await frame(t); v.push(...area(x0, 172, x1, 188, (px, y) => hdr(px, y, 1) - hdr(px, y, 0) * hdr(px, 255 - y, 1) / hdr(px, 255 - y, 0))); } return v.sort((a, b) => a - b)[Math.floor(v.length * 0.9)]; };
  const sunny = await glow(84, 108), away = await glow(200, 224);
  assert.ok(sunny > 60 && sunny > 1.8 * away, `extra green towards the sun ${sunny.toFixed(0)}, away from it ${away.toFixed(0)}`);
  await frame(1240); assert.ok(area(84, 150, 108, 188, (px, y) => hdr(px, y, 1)).sort((a, b) => a - b)[456] < 40, "no glow at night"); // median: stars reflect too
});

/** Sand brightness with the grain averaged out: mean of a 7x7 block, red channel. */
const sand = (px, y) => area(px - 3, y - 3, px + 4, y + 4, (a, b) => hdr(a, b, 0)).reduce((a, b) => a + b, 0) / 49;
const quant = (v, q) => v.sort((a, b) => a - b)[Math.floor(v.length * q)];

test("ambient occlusion: hollows between the dunes are darker, with or without the sun", async () => {
  // At night there is no sun, so any large-scale shading of the sand is occlusion. t = 1282: lit from all over by a flash.
  await frame(1282); const v = area(4, 228, 252, 252, sand), dark = quant([...v], 0.05), open = quant([...v], 0.6);
  assert.ok(dark < 0.75 * open, `hollow ${dark.toFixed(0)}, open sand ${open.toFixed(0)}`);
});

test("soft shadows on the sand grow longer as the sun sinks, with blurred edges", async () => {
  const shade = async (t) => { await frame(t); const v = area(6, 226, 250, 250, sand), full = quant([...v], 0.9); return v.map((s) => s / full); };
  const high = await shade(40), low = await shade(700), covered = (v) => v.filter((s) => s < 0.7).length / v.length;
  assert.ok(covered(low) > 1.6 * covered(high), `in shadow: ${(100 * covered(high)).toFixed(0)}% early, ${(100 * covered(low)).toFixed(0)}% at sunset`);
  const half = low.filter((s) => s > 0.5 && s < 0.85).length / low.length;
  assert.ok(half > 0.2, `${(100 * half).toFixed(0)}% in half-shadow`);
});

test("the boat drops a soft shadow on the water, wider and fainter with distance", async () => {
  // Follow the shadow's axis, which leans away from the sun at x = 96, and compare with the same distance on the sun's other side. Waves average out.
  const at = async (y0, y1) => { let q = 0; for (let t = 480; t < 640; t += 10) { await frame(t); const b = 9 * t / 64 - 16, mid = Math.round(b + (b - 96) * ((y0 + y1) / 2 - 128) / 64); const lit = (cx) => stats(area(cx - 4, y0, cx + 5, y1, (px, y) => hdr(px, y, 1)))[0]; q += lit(mid) / lit(192 - mid) / 16; } return q; };
  const near = await at(154, 164), far = await at(180, 190);
  assert.ok(near < 0.75, `near the boat ${near.toFixed(2)}`); assert.ok(far > near + 0.08, `further away ${far.toFixed(2)}, near ${near.toFixed(2)}`);
});

const HAPPY_NEW_YEAR = [
  "#...#..###..####..####..#...#....#...#.#####.#...#....#...#.#####..###..####.",
  "#...#.#...#.#...#.#...#.#...#....##..#.#.....#...#....#...#.#.....#...#.#...#",
  "#...#.#...#.#...#.#...#..#.#.....#.#.#.#.....#...#.....#.#..#.....#...#.#...#",
  "#####.#####.####..####....#......#..##.####..#.#.#......#...####..#####.####.",
  "#...#.#...#.#.....#.......#......#...#.#.....#.#.#......#...#.....#...#.#.#..",
  "#...#.#...#.#.....#.......#......#...#.#.....##.##......#...#.....#...#.#..#.",
  "#...#.#...#.#.....#.......#......#...#.#####.#...#......#...#####.#...#.#...#",
];
/** Reads gold pixels in rows 82..95 back as text, one character per 2x2 block. */
const lettering = () => Array.from({ length: 7 }, (_, r) => Array.from({ length: 77 }, (_, c) => ([0, 1].every((d) => [500, 330, 90].every((v, k) => hdr(49 + d + 2 * c, 82 + d + 2 * r, k) === v)) ? "#" : ".")).join(""));

test("HAPPY NEW YEAR appears with the first firecracker, stays for the show, and shines in the water", async () => {
  await frame(1279); assert.ok(!lettering().join("").includes("#"), "too early");
  for (const t of [1280, 1500, 1800, 2047]) { await frame(t); assert.deepEqual(lettering(), HAPPY_NEW_YEAR); }
  await frame(1400); const lit = area(49, 160, 203, 174, (px, y) => hdr(px, y, 0) > 120).filter(Boolean).length;
  assert.ok(lit > 250, `${lit} pixels of it in the sea`);
});

test("spray: droplets leap off the foam line, rise, and fall back", async () => {
  // At night the water is dark, so droplets stand out. Count bright lone pixels up to 16 rows above the foam.
  const drops = async (t) => { await frame(t); const at = []; for (let px = 2; px < 254; px++) { let foam = 0, fy = 0; for (let y = 186; y < 230; y++) if (hdr(px, y, 0) > foam && hdr(px, y + 1, 0) > 60) { foam = hdr(px, y, 0); fy = y; } for (let y = fy - 17; y < fy - 4; y++) { const v = hdr(px, y, 0); if (v > 60 && v > hdr(px - 1, y, 0) + 40 && v > hdr(px + 1, y, 0) + 40) at.push(fy - y); } } return at; };
  const a = await drops(1240), b = await drops(1244);
  assert.ok(a.length > 30 && a.length < 200, `${a.length} droplets`);
  assert.ok(Math.max(...a) >= 13, `highest ${Math.max(...a)} rows`); assert.notDeepEqual(a, b);
});

test("spray looks random: no little shape repeats along the shore", async () => {
  await frame(1240); const pts = [];
  for (let y = 176; y < 212; y++) for (let px = 1; px < 255; px++) { const v = hdr(px, y, 0); if (v > 60 && v > hdr(px - 1, y, 0) + 40 && v > hdr(px + 1, y, 0) + 40) pts.push([px, y]); }
  // The same offset between many pairs of near neighbours means a repeated motif.
  const same = {}; for (const [a, b] of pts) for (const [c, d] of pts) if (d > b && d - b < 12 && Math.abs(c - a) < 12) { const k = `${c - a},${d - b}`; same[k] = (same[k] ?? 0) + 1; }
  const top = Math.max(...Object.values(same)); assert.ok(top < 0.12 * pts.length, `one offset repeats ${top} times among ${pts.length} droplets`);
});
