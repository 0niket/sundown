// Reference model of one frame, written for reading. The tests compare the machine code with it, stage by stage.
// Colours are linear light, [r, g, b, unused]. The picture is 512x512, with the horizon at row 256.
const { sqrt, floor, abs, min, max, round } = Math;
export const N = 512;
export const hash = (n) => { n = Math.imul(n + 40503, n + 40503); return (Math.imul(n, 1000003) >>> 16) / 65536; };
export const clamp = (x) => min(1, max(0, x));
/** Smoothstep of (x - a) * k. */
export const smooth = (x, a, k) => { const t = clamp((x - a) * k); return t * t * (3 - 2 * t); };
/** Sine of x turns, as a parabola. */
export const sin = (x) => { const r = x - round(x); return 16 * r * (0.5 - abs(r)); };
const V = (f) => [f(0), f(1), f(2), f(3)];
const mix = (a, b, f) => V((c) => a[c] + (b[c] - a[c]) * f);
const add = (...v) => V((c) => v.reduce((s, q) => s + q[c], 0));
const mul = (a, k) => V((c) => a[c] * (k.length ? k[c] : k));

/** Colours are stored as bytes b, meaning (b / 128)^2. */
export const PALETTE = [
  [30, 47, 72], [112, 78, 54], [128, 99, 68], [57, 53, 60], [8, 13, 21], [29, 24, 29], // 0 top 1 horizon 2 sun 3 cloud shade 4 night 5 flash on cloud
  [206, 157, 91], [24, 21, 22], // 6 lettering 7 boat
  [8, 27, 30], [91, 77, 61], [18, 21, 29], [50, 46, 50], // 8 water 9 sand 10 moonlight 11 flash
  [128, 60, 40], [52, 128, 74], [76, 81, 128], [128, 107, 57], [128, 60, 115], // 12..16 firecrackers
  [0, 51, 72], // 17 how much sooner green and blue fade at dusk
];
export const colour = (i) => V((c) => ((PALETTE[i][c] ?? 0) / 128) ** 2);

/** The noise texture: height, slope in x, slope in y, hollowness. */
export const texture = () => {
  const T = new Float32Array(N * N * 4), P = 0x3ffff, h = (p) => T[(p & P) * 4];
  for (let p = 0; p <= P; p++) for (let S = 128; S; S >>= 1) for (let k = 0; k < 4; k++) {
    const bx = k & 1, by = k >> 1, x = p & 511, y = p >> 9, m = -S & 511;
    const corner = ((((p & (m << 9 | m)) + bx * S + (by * S << 9)) & P) & (m << 9 | m));
    T[p * 4] += S / 256 * abs(smooth((x & (S - 1)) / S, 0, 1) - 1 + bx) * abs(smooth((y & (S - 1)) / S, 0, 1) - 1 + by) * hash(corner);
  }
  for (let p = 0; p <= P; p++) { T[p * 4 + 1] = h(p + 1) - h(p - 1); T[p * 4 + 2] = h(p + 512) - h(p - 512); T[p * 4 + 3] = h(p + 8) + h(p - 8) + h(p + 4096) + h(p - 4096) - 4 * h(p); }
  return T;
};
/** Bilinear sample of a square image of 4-vectors, 2^s wide. */
const sample = (I, s, u, v) => {
  const a = floor(u), b = floor(v), w = 1 << s, at = (p) => { const i = (p & 0x3ffff) * 4; return V((c) => I[i + c] ?? 0); }, p = (a & (w - 1)) + (b << s);
  return mix(mix(at(p), at(p + 1), u - a), mix(at(p + w), at(p + w + 1), u - a), v - b);
};
/** A drawing of 1-bit dots, blurred between dots. */
export const BOAT = { stride: 6, rows: `
................................................
......................#.........................
......................#.........................
......................##........................
.....................###........................
....................#.##........................
...................#..##........................
..................#...##........................
.................#....###.......................
................#.....#..#......................
...............#......#...#.....................
..............#.......#....#....................
.............#........#.....#...................
............#.........#......#..................
...........#..........#.......#.................
..........#.....############...#................
.........#......############....#...............
........#.......##..##..##.......#..............
.......#........##..##..##........#.............
......#.........##..##..##.........#............
.....#..........##########..........#........##.
....#...........##########...........#...######.
##.#............##########............########..
####........###############.....#############...
#############################################...
############################################....
.##########################################.....
.#########################################......
..#######################################.......
...####################################.........
....#################################...........`.trim().split("\n") };
export const HAPPY = { stride: 24, rows: `
###......###........###........########......########....###......###..........##........##....##########..###......##.......###........###......###...#########.......###........########....
###......###........####.......##########....#########....###.....###..........###.......##....##########..###......###.....###.........####....####..##########.......####.......#########...
###......###.......#####.......####..####....###...####...###....###...........####......##....####........####....####.....###..........###....###...####............#####.......####..####..
###......###.......######......###.....###...###....###....###...###...........#####.....##....###..........###....#####....###..........###....##....###.............######......###....####.
###......###.......##.###......###.....###...###....###....###..###............#####.....##....###..........###....#####...###............###..###....####............##.###......###.....###.
###......###......###..##......###.....###...###....###.....##..###............######....##....###..........###...###.##...###.............##..##.....###............###..##......###.....##..
############......###..###.....###....####...###....###.....######.............##..###...##....########......###..##..##...###.............######.....########.......###..###.....###....###..
############......##...###.....####..####....###..#####......#####.............##..####..##....########......###..##..###..##...............####......########......###...###.....#########...
############.....###....##.....#########.....#########.......####..............##...###..##....########......###.###..###.###...............####......########......###....##.....########....
###......###.....##########....########......#######..........###..............##....######....###...........###.###...##.###...............###.......###...........##########....####.###....
###......###....###########....###...........###..............###..............##.....#####....###............#####....######...............###.......####.........###########....###...###...
###......###....###.....####...###...........###..............###..............##......####....###............#####....#####................###.......###..........###.....####...###...####..
###......###....###......###...###...........###..............###..............##......####....####...........#####.....####................###.......####.........###......###...###....###..
###......###...###.......###...###...........###..............###..............##.......###....##########......###......####................###.......##########..###.......###...###.....###.
###......###...###........###..###...........###..............###..............##........##....##########......###......###.................###.......##########..###........###..###.....####`.trim().split("\n") };
const dots = (d, u, v) => { const a = floor(u), b = floor(v), q = (x, y) => (d.rows[y]?.[x] === "#" ? 1 : 0), l = (y) => q(a, y) + (q(a + 1, y) - q(a, y)) * (u - a); return l(b) + (l(b + 1) - l(b)) * (v - b); };

// The show: 64 shells of 512 stars. Physics in 3D, solved exactly so that a frame needs only t:
// a star with drag K and gravity G obeys v' = -K v - G, so after a seconds it has moved v0 q - G (a - q) / K, with q = (1 - e^-Ka) / K.
export const SHELLS = 64, STARS = 512, TRAIL = 8, LIFE = 2.5;
const K = 1.6, G = 0.25, WIND = 0.05;
/** e^x for x <= 0. */
export const exp = (x) => max(0, 1 + x / 16) ** 16;
/** Shell k at tick t, or null when it is not in the air. Ages are in units of 64 ticks. It climbs for 0.75, bursts at 0. */
export const shell = (k, t) => {
  const age = (t - 1280 - 11 * k) / 64; if (age < -0.75 || age >= LIFE) return null;
  const z = 1 + hash(k * 5 + 3); return { k, age, z, x: (hash(k * 7 + 1) - 0.5) * 1.5 * z, y: (0.45 + 0.35 * hash(k * 11 + 2)) * z };
};
/** Star n of a shell, w steps back along its trail: 3D position, then the camera at the beach, looking out to sea. */
export const star = (S, n, w, t) => {
  const id = S.k * STARS + n, climbing = S.age < 0, a = S.age - w / 48 - (climbing ? n / 4096 : 0), up = min(0, a) / 0.75, b = max(0, a);
  const h = hash(id * 3 + 1) * 2 - 1, turn = hash(id * 7 + 2), r = sqrt(1 - h * h), q = (1 - exp(-K * b)) / K, v = (0.5 + 0.12 * hash(id * 5)) * q + 0.002;
  const x = S.x + v * r * sin(turn) + WIND * (b - q), y = S.y * (1 - up * up) + v * h - G * (b - q) / K, z = S.z + v * r * sin(turn + 0.25);
  const left = max(0, 1 - S.age / LIFE), pop = hash(id * 13 + (t >> 1) * 17), crackle = S.age > 1.1 ? (pop > 0.9 ? 4 : 0.25) : 1;
  const hue = mix(colour(12 + (S.k + (n & 1) * (S.k & 2)) % 5), V(() => 1.5), max(0, 1 - 3 * b));
  return { x, y, z, sx: 256 + 256 * x / z, sy: 256 - 256 * y / z, light: mul(hue, (climbing ? 0.03 : 1.6 * left * left) * (1 - w / TRAIL) * crackle / (z * z)) };
};

let T;
export const frame = (t) => {
  T ??= texture();
  const H = new Float32Array(N * N * 4), C = new Float32Array(N * 258), px = (i, v) => { for (let c = 0; c < 3; c++) H[i * 4 + c] = v[c]; }, get = (i) => V((c) => H[i * 4 + c]);
  const D = V((c) => max(0, (1216 - t) / 1024 - colour(17)[c])), day = D[0], sunY = 60 + t / 4, night = t > 1279;
  let flash = [0, 0, 0, 0]; for (let k = 0; k < SHELLS; k++) { const S = shell(k, t); if (S && S.age >= 0) flash = add(flash, mul(colour(12 + S.k % 5), max(0, 1 - 3 * S.age) ** 2 / S.z)); }
  // 1. Cloud thickness
  for (let y = 0; y < 258; y++) for (let x = 0; x < N; x++) { const z = 9000 / (290 - y); C[y * N + x] = max(0, sample(T, 9, (x - 256) * z / 64 + 296 + t / 12, z * 4 + 60 + t / 40)[0] * 3.6 - 1.75); }
  const cloud = (x, y) => C[(max(0, min(257, y)) | 0) * N + (max(0, x) | 0)];
  // 2. Sky. Light shafts are smooth, so one pixel in four is enough
  let way = 0;
  for (let y = 0; y < 257; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = 192 - x, dy = sunY - y, r2 = (dx * dx + dy * dy) / 65536, c = C[i];
    if (day > 0 && !(i & 3)) { way = 0; for (let j = 1; j < 9; j++) way += cloud(x + dx * j / 9, y + dy * j / 9); }
    const L = 1 / (1 + way / 2), cover = smooth(c, 0, 1.8), halo = 0.03 / (r2 + 0.01), v = y / 256;
    const lit = 1 / (1 + 2.5 * cloud(x + dx / 16, y + dy / 16));
    const air = add(mix(colour(0), colour(1), v * v), mul(colour(2), halo * L + L / (6 * r2 + 1.1) + 90 * smooth(sqrt(r2), 0.058, -80) * (1 - cover)));
    let s = add(mul(mix(air, mix(colour(3), mul(colour(2), 1.6 + 2 * halo), lit), cover * 0.92), D), mul(colour(4), 0.4 + v), mul(mul(colour(5), flash), cover));
    const q = max(0, hash(i + 7) - 0.998) * 500; s = add(s, V(() => q * q * q * (1 - cover) * max(0, 1 - 4 * day)));
    px(i, s);
  }
  // 3. Lights: firecrackers, lettering, boat, lamp
  const splat = (x, y, e) => { const a = floor(x), b = floor(y), f = x - a, g = y - b; if (a < 0 || a > 510 || b < 0 || b > 510) return; [[0, (1 - f) * (1 - g)], [1, f * (1 - g)], [N, (1 - f) * g], [N + 1, f * g]].forEach(([d, w]) => { const i = b * N + a + d; px(i, add(get(i), mul(e, w))); }); };
  for (let k = 0; k < SHELLS; k++) {
    const S = shell(k, t); if (!S) continue;
    // Smoke: a soft puff of noise where the shell burst, drifting with the wind, lit by every burst in the sky
    if (S.age > 0) { const R = 40 + 24 * S.age, x0 = 256 + 256 * S.x / S.z + 10 * S.age, y0 = 256 - 256 * S.y / S.z;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const px_ = (x0 | 0) + x - 64, py = (y0 | 0) + y - 64; if (px_ < 0 || px_ > 511 || py < 0 || py > 256) continue; const i = py * N + px_, r = sqrt((x - 64) ** 2 + (y - 64) ** 2);
        const d = smooth(r, R, -1 / R) * max(0, sample(T, 9, px_ - t / 4 + 99 * k, py * 1.5)[0] - 0.3) * (1 - S.age / LIFE); px(i, add(get(i), mul(add(flash, colour(4)), d * 0.5))); } }
    for (let n = 0; n < STARS; n++) for (let w = 0; w < TRAIL; w++) { const s = star(S, n, w, t); splat(s.sx, s.sy, s.light); }
  }
  if (night) {
    for (let y = 171; y < 203; y++) for (let x = 60; x < 460; x++) { const i = y * N + x; px(i, mix(get(i), colour(6), smooth(dots(HAPPY, (x - 60) * 0.48, (y - 171) * 0.48), 0.3, 2.5))); }
  }
  const boatX = t * 19 / 64 - 88, boatY = 211 + sin(t / 256) * 1.5;
  for (let y = (boatY | 0) + 1; y < (boatY | 0) + 49; y++) for (let x = max(0, boatX | 0); x < min(N, (boatX | 0) + 84); x++) { const i = y * N + x; px(i, mix(get(i), mul(colour(7), add(mul(D, 2), add(V(() => 0.3), flash))), smooth(dots(BOAT, (x - boatX) / 1.75, (y - boatY) / 1.55), 0.15, 1.8))); }
  splat(boatX + 39.5, boatY + 1.5, mul(colour(6), 6));
  // 4. Sea and sand
  const mirror = (x, y) => get((max(0, min(256, y)) | 0) * N + (max(0, min(511, x)) | 0));
  let over = 0;
  for (let y = 257; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, q = y - 256, z = 4000 / (q + 6), X = (x - 256) * z / 256;
    const shore = y - 404 - 14 * sin(x / 565 + 0.16) - 9 * sin(t / 256) - 30 * (sample(T, 9, x * 0.7, 40 + t / 32)[0] - 0.5);
    const wave = mul(add(sample(T, 9, X * 3 + t / 6, z * 9 + t / 3), sample(T, 9, X * 7 - t / 5, z * 21 + t / 2)), 14), nx = wave[1], ny = wave[2];
    const fresnel = 0.06 + 0.94 * clamp(1 - q / 300 + ny / 4) ** 3, glow = 1 + 5 * clamp(1.2 * ny) / (1 + ((x - 192) / 110) ** 2);
    const centre = boatX + 40, off = abs(x - centre - (centre - 192) * q / 128), blur = 8 + 0.35 * q;
    const shade = 1 - 0.6 * smooth(off, 38 + blur, -0.5 / blur) * clamp(1 - q / 170) * clamp(3 * day);
    let out = mul(add(mul(mirror(x + nx * (8 + 0.3 * q), 256 - abs(0.8 * q - ny * (30 + 0.9 * q))), fresnel), mul(mul(colour(8), D), glow), mul(colour(4), 0.2)), shade);
    if (shore > -60) {
      const n = sample(T, 9, x * 1.1, y * 2.9), f = sample(T, 9, x * 1.4 + t / 11, y * 3.1 - t / 9)[0], grain = hash(i * 3 + 5);
      if (!(i & 1)) { over = 0; for (let j = 1; j < 4; j++) over += max(0, sample(T, 9, (x + (192 - x) * j / 64) * 1.1, (y - 1.6 * j) * 2.9)[0] - n[0] - j * (260 - sunY) / 5200); }
      const wet = smooth(shore, 52, -1 / 48), sunlit = 0.32 + 0.75 / (1 + 8 * over) * clamp(0.75 - 9 * n[2]);
      const light = add(mul(D, sunlit), colour(10), mul(colour(11), flash)), albedo = mul(colour(9), (0.8 + 0.16 * grain + 0.3 * n[0]) / (1 + 2.2 * max(0, n[3])));
      let sand = mul(albedo, light); sand = mix(sand, add(mul(sand, 0.35), mul(mirror(x + 160 * n[1], 256 - 0.75 * q + 160 * n[2]), 0.4)), wet);
      const lace = smooth(abs(f - 0.47), 0.05, -33) * smooth(shore, -58, 0.02) * 0.75, edge = smooth(shore + 26 * (f - 0.5), -16, 0.08);
      out = mix(mix(out, sand, smooth(shore, -2, 0.25)), add(mul(D, 0.9), V((c) => 0.06 + 0.35 * flash[c])), max(lace, edge) * smooth(shore, 5, -0.17) * 0.9);
    }
    px(i, out);
  }
  // 5. Bloom: a 64x64 copy, blurred
  let B = new Float32Array(64 * 65 * 4);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) B[((i >> 12) * 64 + ((i & 511) >> 3)) * 4 + c] += min(H[i * 4 + c], 12) / 64;
  for (let p = 0; p < 8; p++) { const d = p & 1 ? 256 : 4, Q = B.slice(); for (let i = 0; i < 64 * 64 * 4; i++) B[i] = ((Q[i - d] ?? 0) + 2 * Q[i] + (Q[i + d] ?? 0)) / 4; }
  // 6. Film curve
  const out = new Uint8ClampedArray(N * N * 4);
  let b;
  for (let i = 0; i < N * N; i++) { const at = (x) => min(63, max(0, (x - 3.5) / 8)), dither = hash(i + 991) - 0.5; if (!(i & 1)) b = sample(B, 6, at(i & 511), at(i >> 9));
    for (let c = 0; c < 3; c++) { const v = H[i * 4 + c] * 0.92 + b[c] * 0.17; out[i * 4 + c] = max(0, sqrt(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14)) * 255 + dither); } out[i * 4 + 3] = 255; }
  return { H, C, B, out };
};
