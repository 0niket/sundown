# Intent: sunya

*Sunya* is Sanskrit for zero. It has the sun in it.

## Purpose

Play a short looping animation in a web page: the sun goes down over a calm, empty beach, a
fishing boat crosses the sea from left to right, night falls, and firecrackers go off.

The whole thing is one file, as small as we can make it. That file is a valid WebAssembly module
and a web page at the same time. Every byte is written by hand in `src/wasm32/beach.hex`, with no
compiler, assembler or code generator.

## Story (one loop is 2,048 ticks of 16 ms, 32.8 seconds)

| Ticks | What happens |
| --- | --- |
| 0 to 800 | The sun sinks to the horizon. The boat comes in from the left and passes in front of it as it sets |
| 800 to 1,220 | Dusk. The sky reddens, blue goes first and red last. Stars come out |
| 1,220 to 2,047 | Night. Firecrackers burst over the sea and reflect in the water. The boat leaves on the right |

## Behavior and priorities

1. `f(t)` draws one 256x256 RGBA frame at address 0 of the exported memory `m`
2. A frame depends only on `t`. The same `t` always gives the same bytes
3. No imports, no traps for any `t`, and `zero verify-wasm-leaf` proves every memory access in bounds
4. Every pixel is opaque
5. The sea shows what is above it: sun, sunset and firecrackers, broken up by moving waves
6. Size comes before detail. The size test only ever goes down once the scene is complete
7. The loop follows the clock and stays under 45 seconds on any device
8. There are no people

## Out of scope

- Sound, interaction, WebGPU
- Photo-realism. It is pixel art
