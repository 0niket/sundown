# sunya

*Sunya* is Sanskrit for zero. It has the sun in it.

The sun goes down on an empty beach while a fishing boat crosses the sea. Night falls, and firecrackers go off over
the water. All of it is **one hand-written file of 1,147 bytes**, and one loop takes 32.8 seconds.

![The whole loop](evidence/sunya.gif)

`index.html` is a valid WebAssembly module *and* the web page that plays it. The page sits in a custom section that
WebAssembly ignores. The browser runs its script and reads the rest of the module as a comment. The script fetches its own
page, starts it as WebAssembly, and copies 256x256 pixels to a canvas. No libraries, imports, GPU or build step.

```sh
python3 -m http.server 8000   # then open http://localhost:8000/
```

It needs a server because a page opened from disk can't fetch itself, and a browser with `Response.bytes()`.

## How it is written

It follows [zerolang](https://github.com/vercel-labs/zerolang): there is no source language, compiler or assembler. The
program is [`src/wasm32/beach.hex`](src/wasm32/beach.hex), written as bytes by an AI agent, with a comment on each line.
`zero` checks it and copies it, but never writes an instruction. Two things were done by tools: `zero fmt --fix-sizes`
counts section sizes, and the page's HTML and JavaScript text was converted to hex by a script.

- **Sky**: a gradient, plus a sun that is just `K / distance²`. Blue light runs out first and red last, which makes the dusk
- **Sea**: the finished sky, mirrored and pushed sideways by waves, so it reflects firecrackers with no extra code
- **Boat**: a 16x14 drawing in 28 bytes, at twice its size. It is drawn before the sea, so the water mirrors it too
- **Firecrackers**: 128 sparks each, with trails, gravity and two colours. Each burst lights the sand

## Evidence

![Real Chrome, playing in real time](evidence/contact-sheet.png)

| Claim | Evidence |
| --- | --- |
| 1,147 bytes, accepted as WebAssembly | [verify.txt](evidence/verify.txt) |
| `zero` proves all 3 loops bounded and all 6 memory accesses in bounds | [verify.txt](evidence/verify.txt) |
| Chrome shows exactly the pixels the module computes | `tests/page.test.mjs` |
| One loop takes 32.77 s in Chrome, with no page errors | [chrome-run.txt](evidence/chrome-run.txt) and the screenshots |
| Tests came first, in small steps | [tdd-log.md](evidence/tdd-log.md) and the red and green commits |
| Every trim kept every test passing | [size-log.md](evidence/size-log.md), which now includes refactors that keep all 2,048 frames identical |

Run it all with `zero` on the path, Node 22 or later, Playwright and Chrome:

```sh
sh tools/build.sh && node --test tests/*.test.mjs
```

## Next to the work that inspired it

Chris Tate's zerolang examples do far more: 3D ocean waves, smoke, a city, sound. This one aims only at being small.

| Page | Module | HTML and shader | Total bytes |
| --- | --- | --- | --- |
| zerolang `ocean-wasm` | 7,197 | 40,354 | 47,551 |
| zerolang `fireworks` | 18,137 | 30,805 | 48,942 |
| **sunya** | in one file | in one file | **1,147** |

Their optional multi-threaded modules are not counted. Sizes are from zerolang at `549e2715`.

## Known limits

- Tested in Chrome 159 only
- On a device that can't keep up, it skips frames to stay on time
- The loop restarts with a cut from night to afternoon
