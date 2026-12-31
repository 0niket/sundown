// Time per frame in V8, over the whole loop.
import { readFileSync } from "node:fs";
const { f } = (await WebAssembly.instantiate(readFileSync(new URL("../index.html", import.meta.url)))).instance.exports;
for (let t = 0; t < 2048; t += 4) f(t); // warm up
const ms = []; for (let t = 0; t < 2048; t++) { const a = performance.now(); f(t); ms.push(performance.now() - a); }
ms.sort((a, b) => a - b);
console.log(`2048 frames: median ${ms[1024].toFixed(2)} ms, p99 ${ms[2027].toFixed(2)} ms, worst ${ms[2047].toFixed(2)} ms (budget 16 ms)`);
