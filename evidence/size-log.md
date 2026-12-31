# Size log

Written by `tools/golf.sh`. Every row passed the whole test suite.

| Bytes | Saved | Step |
| --- | --- | --- |
| 1297 | | whole story, one file, before trimming |
| 1294 | 3 | page: f returns 0 and is called inside putImageData |
| 1230 | 64 | eight people in one loop, sprite inlined |
| 1206 | 24 | burst and clamp inlined, one function type |
| 1193 | 13 | burst: one-byte angle step, signed-byte speed, saturating clamp |
| 1165 | 28 | sky, sea and sand arithmetic; select instead of if |
| 1162 | 3 | float constants as converted integers; renamed to kilosun |
| 1161 | 1 | fix dark specks: spark brightness can't go negative, so the clamp gets shorter too |
| 1135 | 3 | refactor, all frames identical: boat column and its offset in one OR |
| 1133 | 2 | refactor, all frames identical: leading zeros of the boat come free |
| 1147 | | scene change, not a trim: people out, fishing boat in, loop tied to the clock (see the TDD log) |
| 2018 | -11 | refactor, all frames identical: skip alpha, and compute either sand or sea, for speed |
| 2329 | 11 | refactor, all frames identical: share t / 8 |
| 2323 | 6 | refactor, all frames identical: share the distance from the horizon |
| 2319 | 4 | refactor, all frames identical: share x, and describe the locals |
| 5512 | -192 | perf: sample textures without function calls (first frame 226 ms, day 52.7 ms, sunset 51.5 ms, show 62.4 ms in Chrome 159.0.8154.112) |
| 5576 | -64 | perf: shoreline table, no sea under dry sand, no sun march at night (first frame 205 ms, day 45.4 ms, sunset 45.6 ms, show 47.7 ms in Chrome 159.0.8154.112) |
| 5599 | -23 | perf: star properties once per star, not once per trail step (first frame 211 ms, day 45.3 ms, sunset 45.6 ms, show 47.3 ms in Chrome 159.0.8154.112) |
| 5628 | -29 | perf: share smooth light between neighbouring pixels (first frame 189 ms, day 34.1 ms, sunset 33.8 ms, show 40.3 ms in Chrome 159.0.8154.112) |
