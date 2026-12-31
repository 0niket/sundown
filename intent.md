# Intent: sundown

## Purpose

Play a short looping animation in a web page: the sun goes down over a calm, empty beach, a
fishing boat crosses the sea from left to right, night falls, firecrackers go off, and the sky
says HAPPY NEW YEAR.

The whole thing is one file, as small as we can make it. That file is a valid WebAssembly module
and a web page at the same time. Every byte is written by hand in `src/wasm32/beach.hex`, with no
compiler, assembler or code generator.

## Story (one loop is 2,048 ticks of 16 ms, 32.8 seconds)

| Ticks | What happens |
| --- | --- |
| 0 to 800 | The sun sinks to the horizon. The boat comes in from the left and passes in front of it as it sets |
| 800 to 1,220 | Dusk. The sky reddens, blue goes first and red last. Stars come out |
| 1,220 to 2,047 | Night. From tick 1,280, shells climb from the sea and burst around the words HAPPY NEW YEAR, and all of it reflects in the water and the wet sand. The boat leaves on the right |

## Behavior and priorities

1. `f(t)` draws one 512x512 RGBA frame at address 0 of the exported memory `m`
2. A frame depends only on `t`. The same `t` always gives the same bytes
3. No imports, no traps for any `t`, and `zero verify-wasm-leaf` proves every memory access in bounds
4. Every pixel is opaque
5. The sea shows what is above it: sun, sunset and firecrackers, broken up by moving waves
6. Every byte has to earn its place. A new feature may raise the size limit, a refactor can only lower it
7. The loop follows the clock and stays under 45 seconds on any device
8. There are no people
9. Light is computed in HDR and tone-mapped once, at the end
10. The scene has procedural noise, an HDR sky, volumetric light, a planar reflection, a roughness map, subsurface
    scattering, ambient occlusion, soft shadows, smoke and bloom. The machine code must match `tests/model.mjs`, which has
    them all, stage by stage
11. The firecrackers are 3D particles with drag, gravity and wind: 64 shells of 512 stars, thousands at once
12. It looks real, not pixelated: smooth shapes, soft edges, film-like light
13. At least 25 frames a second in Chrome on a 2.1 GHz server core

## Out of scope

- Sound, interaction, WebGPU
- A city
