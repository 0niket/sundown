# sundown

[![CI](https://github.com/0niket/sundown/actions/workflows/ci.yml/badge.svg)](https://github.com/0niket/sundown/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The sun goes down over an empty beach while a fishing boat crosses the sea. Night falls, and 32,768 stars burst from
64 firecracker shells in 3D, around the words HAPPY NEW YEAR. All of it is **one hand-written file of 5,936 bytes**.

<p align="center"><img src="evidence/sundown.gif" width="512" alt="A fishing boat passes in front of the setting sun, then 3D firecrackers burst around the words Happy New Year and reflect in the sea and the wet sand"></p>

`index.html` is a valid WebAssembly module *and* the web page that plays it. The page sits in a custom section that
WebAssembly ignores. The browser runs its script and reads the rest of the module as a comment. There are no libraries,
no imports, no GPU, no image files and no build step. Every pixel is computed on the CPU.

## Run it

```sh
git clone https://github.com/0niket/sundown && cd sundown
python3 -m http.server 8000   # then open http://localhost:8000/
```

It needs a server because a page opened from disk can't fetch itself, and a browser with `Response.bytes()`.

## Run it without a browser

`sundown` is the same animation again, hand-written as **8,002 bytes of x86-64 machine code** for Linux. It is a static
executable: no libraries, no interpreter, and nothing between it and the processor but the kernel. It writes pictures to
its standard output, so any video player that reads a stream can show them.

```sh
./sundown | ffplay -framerate 31.25 -f image2pipe -c:v pam -i -
```

It needs a processor with SSE4.1. Its source is [`src/x86_64/sundown.hex`](src/x86_64/sundown.hex).
`npm run compare` checks all 1,024 of its pictures against the web version. The last result is in
[`evidence/native-run.txt`](evidence/native-run.txt).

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
`zero` checks the bytes and copies them, but never writes an instruction. Tools did four things: `zero fmt --fix-sizes`
counts section sizes, scripts turned the page's text, the palette and the drawings of the boat and lettering
into hex, a script turned the native version's constants into hex, and another reported branch distances to type in. The lettering is drawn from Carlito Bold.

[`tests/model.mjs`](tests/model.mjs) is the same program written for reading. The tests compare the machine code with it,
stage by stage. [`intent.md`](intent.md) says what the program should do. [`CONTRIBUTING.md`](CONTRIBUTING.md) explains the red, green,
refactor steps behind each commit.

## Inspired by

- [zerolang](https://github.com/vercel-labs/zerolang) by Vercel Labs, for the idea of writing machine code directly and the tools that check it
- Chris Tate's [ocean](https://github.com/vercel-labs/zerolang/tree/main/examples/ocean-wasm) and
  [fireworks](https://github.com/vercel-labs/zerolang/tree/main/examples/fireworks) examples in that repository

## Known limits

- `zero` proves that the WebAssembly version stays inside its memory. The native version has no such proof, only tests
- Tested in Chrome 159 only, and not yet on a phone
- On a device that can't keep up, it skips frames to stay on time
- The loop restarts with a cut from night to afternoon

## License

[MIT](LICENSE)
