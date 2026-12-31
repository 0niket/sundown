# sundown

[![CI](https://github.com/0niket/sundown/actions/workflows/ci.yml/badge.svg)](https://github.com/0niket/sundown/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The sun goes down over an empty beach while a fishing boat crosses the sea. Night falls, and 32,768 stars burst from
64 firecracker shells in 3D, around the words HAPPY NEW YEAR. All of it is **one hand-written file of 5,936 bytes**.

<p align="center"><img src="evidence/sundown.gif" width="512" alt="A fishing boat passes in front of the setting sun, then 3D firecrackers burst around the words Happy New Year and reflect in the sea and the wet sand"></p>

`index.html` is a valid WebAssembly module *and* the web page that plays it. The page sits in a custom section that
WebAssembly ignores. The browser runs its script and reads the rest of the module as a comment. There are no libraries,
no imports, no GPU, no image files and no build step. Every pixel is computed on the CPU.

Prefer pixels? The first version, 2,319 bytes, is at
[`14ac99b`](https://github.com/0niket/sundown/tree/14ac99baa3ad34bfdb56175f5cc4348f1f021f2f).

## Run it

```sh
git clone https://github.com/0niket/sundown && cd sundown
python3 -m http.server 8000   # then open http://localhost:8000/
```

It needs a server because a page opened from disk can't fetch itself, and a browser with `Response.bytes()`.

## What is in it

A 512x512 picture in linear HDR light, with real techniques scaled down to fit a few bytes each.

| Technique | How it works here |
| --- | --- |
| 3D particle physics | Each star has a position, a velocity, drag, gravity and wind in 3D, seen through a perspective camera. The motion is solved exactly, so any frame can be drawn on its own |
| Firecrackers | 64 shells climb from the sea, burst into 512 stars each and droop. Up to 7,680 stars burn at once, and late on each one crackles by itself |
| Smoke | A drifting puff of noise at every burst, lit by the flashes of the others |
| Procedural noise | Eight octaves, baked once, with slopes. It shapes the clouds, waves, dunes and foam |
| HDR sky | Computed, not loaded from an HDRI photo. Bloom and a film curve bring it to the screen |
| Volumetric light | Marches from the sky to the sun through the clouds, which leaves shafts of light |
| Planar reflection | The sea mirrors the sky, boat, stars and lettering, with Fresnel. So does the wet sand |
| Roughness | The slopes of two layers of waves throw each reflection off, which makes the glitter path |
| Subsurface scattering | An approximation: wave crests towards the sun glow with the water's own colour |
| Ambient occlusion | Hollows in the sand are darker |
| Soft shadows | Dunes shade each other as the sun sinks. The boat's shadow blurs and fades with distance |

## How it is written

It follows [zerolang](https://github.com/vercel-labs/zerolang): there is no source language, compiler or assembler. The
program is [`src/wasm32/beach.hex`](src/wasm32/beach.hex), written as bytes by an AI agent, with comments beside them.
`zero` checks the bytes and copies them, but never writes an instruction. Tools did three things: `zero fmt --fix-sizes`
counts section sizes, and scripts turned the page's text, the palette and the drawings of the boat and lettering
into hex. The lettering is drawn from Carlito Bold.

[`tests/model.mjs`](tests/model.mjs) is the same program written for reading. The tests compare the machine code with it,
stage by stage. [`intent.md`](intent.md) says what the program should do. [`CONTRIBUTING.md`](CONTRIBUTING.md) explains the red, green,
refactor steps behind each commit.

## Evidence

![Real Chrome, playing in real time](evidence/contact-sheet.jpg)

| Claim | Evidence |
| --- | --- |
| 5,936 bytes, accepted as WebAssembly | [verify.txt](evidence/verify.txt) |
| `zero` proves all 21 loops bounded and all 30 memory accesses in bounds | [verify.txt](evidence/verify.txt) |
| The machine code draws what the readable model draws, above 38 dB at 8 moments | [beach.test.mjs](tests/beach.test.mjs) |
| The exact physics agrees with 20,000 small steps of the forces | [beach.test.mjs](tests/beach.test.mjs) |
| Chrome shows exactly the pixels the module computes | [page.test.mjs](tests/page.test.mjs) |
| One loop takes 32.8 s in Chrome, with no page errors | [chrome-run.txt](evidence/chrome-run.txt) |
| Tests came first, in small steps | [tdd-log.md](evidence/tdd-log.md) and the commit history |
| What each speed-up gained | [size-log.md](evidence/size-log.md) |

A frame takes 32 to 39 ms in Chrome on a 2.1 GHz cloud server, about 26 to 31 frames a second. The first takes 0.2 s.

```sh
npm install && npm test   # needs zero 0.21.0, Node 22+ and Chrome: see CONTRIBUTING.md
```

## Next to the work that inspired it

Chris Tate's zerolang examples do things this doesn't: a 3D ocean on the GPU, and a city fireworks show with sound.

| Page | Module | HTML and shader | Total bytes |
| --- | --- | --- | --- |
| zerolang `ocean-wasm` | 7,197 | 40,354 | 47,551 |
| zerolang `fireworks` | 18,137 | 30,805 | 48,942 |
| **sundown** | in one file | in one file | **5,936** |

Their optional multi-threaded modules are not counted. Sizes are from zerolang at `549e2715`.

## Known limits

- Tested in Chrome 159 only, and not yet on a phone
- On a device that can't keep up, it skips frames to stay on time
- The loop restarts with a cut from night to afternoon

## License

[MIT](LICENSE)
