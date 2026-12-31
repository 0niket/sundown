# TDD log

Written by `tools/tdd.sh`. Each red row ran before the bytes that make it pass.

| Colour | Step | Pass | Fail | File bytes | First failure |
| --- | --- | --- | --- | --- | --- |
| red | walking skeleton: valid module, verified, opaque frame | 0 | 3 | 0 | Error: ENOENT: no such file or directory, open '/home/claude/zero-beach/index.html' |
| green | walking skeleton: valid module, verified, opaque frame | 3 | 0 | 107 |  |
| red | sunset: sun path, dusk colours, stars | 3 | 3 | 107 | AssertionError [ERR_ASSERTION]: sun missing at 0: 0 px |
| green | sunset: sun path, dusk colours, stars | 6 | 0 | 251 |  |
| red | sea mirrors the sky, foam laps the sand | 6 | 2 | 251 | AssertionError [ERR_ASSERTION]: sea 180.00535714285715,110.54419642857142,75.83080357142858 under sky 130.88482142857143,92.33214285714286,70.853571 |
| green | sea mirrors the sky, foam laps the sand | 8 | 0 | 434 |  |
| red | surfers and dancers | 8 | 2 | 434 | AssertionError [ERR_ASSERTION]: 0 px at 100 |
| green | surfers and dancers | 10 | 0 | 692 |  |
| green | bigger people, redrawn surfer, nobody cut off | 11 | 0 | 694 |  |
| red | firecrackers and their reflection | 12 | 2 | 694 | AssertionError [ERR_ASSERTION]: sparks 63,63,63,63,63,63,63,63,63,63,63,63,63,63,63 |
| green | firecrackers and their reflection | 14 | 0 | 922 |  |
| red | bursts light the sand and scatter | 15 | 1 | 922 | AssertionError [ERR_ASSERTION]: sand 25.539794921875 at the burst, 25.46044921875 later |
| red | bursts light the sand; a scatter test that can fail | 14 | 2 | 922 | AssertionError [ERR_ASSERTION]: sand 25.539794921875 at the burst, 25.46044921875 later |
| green | bursts light the sand and scatter | 16 | 0 | 942 |  |
| red | the module is also the web page | 16 | 1 | 942 | page.evaluate: TypeError: Cannot read properties of null (reading 'getContext') |
| green | the module is also the web page | 17 | 0 | 1297 |  |
| red | size budget 1160 | 17 | 1 | 1297 | AssertionError [ERR_ASSERTION]: 1297 bytes, budget 1160 |
| green | size budget as a ratchet | 18 | 0 | 1297 |  |
| red | sparks must never darken the sky | 18 | 1 | 1162 | AssertionError [ERR_ASSERTION]: t 1330: 0 < 3 at 90,18 |
| red | the loop follows the clock, so it lasts 33 s on any device | 18 | 1 | 1161 | AssertionError [ERR_ASSERTION]: after a stall: tick 314 at 6729 ms, so the loop would run long |
| green | the loop follows the clock, so it lasts 33 s on any device | 19 | 0 | 1174 |  |
| red | nobody on the beach | 16 | 1 | 1174 | AssertionError [ERR_ASSERTION]: 1278 black pixels at t = 0 |
| green | nobody on the beach | 17 | 0 | 978 |  |
| red | a fishing boat crosses from left to right | 17 | 1 | 978 | AssertionError [ERR_ASSERTION]: 0 px at t = 260 |
| green | a fishing boat crosses from left to right | 18 | 0 | 1121 |  |
| red | the boat is reflected in the sea | 18 | 1 | 1121 | AssertionError [ERR_ASSERTION]: 0 px of reflection |
| green | the boat is reflected in the sea | 19 | 0 | 1126 |  |
| red | the boat bobs on the swell | 19 | 1 | 1126 | AssertionError [ERR_ASSERTION]: mast tops 101 |
| green | the boat bobs on the swell | 20 | 0 | 1138 |  |
| red | the reflection stays on its own side | 20 | 1 | 1133 | AssertionError [ERR_ASSERTION]: 21 px of boat at the right edge at t = 60 |
| green | the reflection stays on its own side | 21 | 0 | 1147 |  |
| red | HDR sky and tone mapping | 21 | 2 | 1147 | AssertionError [ERR_ASSERTION]: sun stored as undefined |
| green | HDR sky and tone mapping | 23 | 0 | 1215 |  |
| red | procedural noise and clouds | 23 | 2 | 1215 | AssertionError [ERR_ASSERTION]: varied |
| green | procedural noise and clouds | 25 | 0 | 1478 |  |
| red | volumetric light | 25 | 1 | 1478 | AssertionError [ERR_ASSERTION]: rays line up from r = 62 to 74: 0.34 |
| green | volumetric light | 26 | 0 | 1607 |  |
| red | planar reflection with Fresnel | 26 | 1 | 1607 | AssertionError [ERR_ASSERTION]: reflects 0.73 of the light at the horizon |
| green | planar reflection with Fresnel | 27 | 0 | 1641 |  |
| red | roughness map | 27 | 1 | 1641 | AssertionError [ERR_ASSERTION]: rough patches vary by 2.4% |
| green | roughness map | 28 | 0 | 1706 |  |
| red | subsurface scattering in the wave crests | 28 | 1 | 1706 | AssertionError [ERR_ASSERTION]: extra green towards the sun 34, away from it 13 |
| green | subsurface scattering in the wave crests | 29 | 0 | 1741 |  |
| red | ambient occlusion in the sand | 29 | 1 | 1741 | AssertionError [ERR_ASSERTION]: hollow 61, open sand 64 |
| green | ambient occlusion in the sand | 30 | 0 | 1800 |  |
| red | soft shadows | 30 | 2 | 1800 | AssertionError [ERR_ASSERTION]: in shadow: 21% early, 20% at sunset |
| green | soft shadows | 32 | 0 | 2007 |  |
| red | Happy New Year with the first firecracker | 32 | 1 | 2018 | AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: |
| green | Happy New Year with the first firecracker | 33 | 0 | 2208 |  |
| red | spray particles off the foam | 33 | 1 | 2208 | AssertionError [ERR_ASSERTION]: 4 droplets |
| green | spray particles off the foam | 34 | 0 | 2329 |  |
| red | spray without a repeating pattern | 34 | 1 | 2329 | AssertionError [ERR_ASSERTION]: one offset repeats 13 times among 87 droplets |
| green | spray without a repeating pattern | 35 | 0 | 2340 |  |
| green | sky, clouds, sun, light shafts and stars | 6 | 0 | 2498 |  |
| green | 64 shells of 512 stars in 3D, with smoke, flashes and crackle | 9 | 0 | 3434 |  |
| green | HAPPY NEW YEAR, a proper boat, and its lamp | 11 | 0 | 3767 |  |
| green | a sea of real waves with planar reflection | 12 | 0 | 4316 |  |
| green | wet sand, dune shadows and lacy foam | 13 | 0 | 4874 |  |
| green | bloom and film curve: the realistic picture is complete | 15 | 0 | 5320 |  |
| green | lettering from a real typeface, smoother rigging | 15 | 0 | 5936 |  |
