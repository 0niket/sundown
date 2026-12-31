# sundown

[![CI](https://github.com/0niket/sundown/actions/workflows/ci.yml/badge.svg)](https://github.com/0niket/sundown/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The sun goes down over an empty beach while a fishing boat crosses the sea. Night falls, firecrackers go off, and the sky
says happy new year. All of it is **one hand-written file of 2,319 bytes**.

<p align="center"><img src="evidence/sundown.gif" width="512" height="512" alt="Pixel-art loop: a fishing boat passes in front of the setting sun, then firecrackers burst around the words Happy New Year"></p>

`index.html` is a valid WebAssembly module *and* the web page that plays it. The page sits in a custom section that
WebAssembly ignores. The browser runs its script and reads the rest of the module as a comment. There are no libraries,
no imports, no GPU, no image files and no build step.

## Run it

```sh
git clone https://github.com/0niket/sundown && cd sundown
python3 -m http.server 8000   # then open http://localhost:8000/
```

It needs a server because a page opened from disk can't fetch itself, and a browser with `Response.bytes()`.

## What is in it

Everything runs on the CPU, for each of 256x256 pixels. The techniques are real, scaled down to fit a 2D scene.

| Technique | How it works here |
| --- | --- |
| Procedural noise | Four octaves of tileable value noise, baked once. It shapes the clouds, the dunes and the wind on the water |
| HDR sky | The sky is stored as unclamped light, computed rather than loaded from an HDRI photo. A film-like curve maps it to the screen |
| Volumetric light | Each sky pixel marches 16 steps to the sun and counts the cloud in the way, which leaves shafts of light |
| Planar reflection | The sea mirrors the HDR sky, boat, sparks and lettering at the horizon, with Fresnel falloff towards the shore |
| Roughness map | Noise laid flat on the sea. Glassy patches mirror, rough ones scatter the reflection into glitter |
| Subsurface scattering | An approximation: wave crests between you and the sun glow with the water's own colour |
| Ambient occlusion | Hollows in the dunes see less sky, so they are darker, even at night |
| Soft shadows | Dunes shade each other for longer as the sun sinks. The boat's shadow widens and fades with distance |
| Particles | 256 sparks with trails and gravity, and 128 droplets of spray |

## How it is written

It follows [zerolang](https://github.com/vercel-labs/zerolang): there is no source language, compiler or assembler. The
program is [`src/wasm32/beach.hex`](src/wasm32/beach.hex), written as bytes by an AI agent, with comments beside them.
`zero` checks the bytes and copies them, but never writes an instruction. Tools did three things: `zero fmt --fix-sizes`
counts section sizes, and scripts turned the page's text and the drawing of the lettering into hex.

[`intent.md`](intent.md) says what the program should do. [`CONTRIBUTING.md`](CONTRIBUTING.md) explains the red, green,
refactor steps behind each commit.

## Evidence

![Real Chrome, playing in real time](evidence/contact-sheet.png)

| Claim | Evidence |
| --- | --- |
| 2,319 bytes, accepted as WebAssembly | [verify.txt](evidence/verify.txt) |
| `zero` proves all 9 loops bounded and all 16 memory accesses in bounds | [verify.txt](evidence/verify.txt) |
| Chrome shows exactly the pixels the module computes | [page.test.mjs](tests/page.test.mjs) |
| One loop takes 32.76 s in Chrome, with no page errors | [chrome-run.txt](evidence/chrome-run.txt) |
| Each technique does what the table says | One or more tests each in [beach.test.mjs](tests/beach.test.mjs) |
| Tests came first, in small steps | [tdd-log.md](evidence/tdd-log.md) and the commit history |
| Refactors keep all 2,048 frames identical | [refactor.sh](tools/refactor.sh) and [size-log.md](evidence/size-log.md) |

A frame takes about 8.4 ms on a 2.1 GHz cloud CPU. The loop leaves 16 ms.

```sh
npm install && npm test   # needs zero 0.21.0, Node 22+ and Chrome: see CONTRIBUTING.md
```

## Next to the work that inspired it

Chris Tate's zerolang examples are bigger scenes: a 3D ocean, and a city fireworks show with smoke and sound.

| Page | Module | HTML and shader | Total bytes |
| --- | --- | --- | --- |
| zerolang `ocean-wasm` | 7,197 | 40,354 | 47,551 |
| zerolang `fireworks` | 18,137 | 30,805 | 48,942 |
| **sundown** | in one file | in one file | **2,319** |

Their optional multi-threaded modules are not counted. Sizes are from zerolang at `549e2715`.

## Known limits

- Tested in Chrome 159 only
- On a device that can't keep up, it skips frames to stay on time
- The loop restarts with a cut from night to afternoon

## License

[MIT](LICENSE)
