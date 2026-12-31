// Lab equipment: write frames as raw RGBA to stdout for ffmpeg. node tools/raw.mjs <ticks per frame>
import { readFileSync, writeSync } from "node:fs";
const { f, m } = (await WebAssembly.instantiate(readFileSync(new URL("../index.html", import.meta.url)))).instance.exports;
for (let t = 0; t < 2048; t += +process.argv[2]) { f(t); const b = Buffer.from(m.buffer, 0, 1048576); for (let o = 0; o < b.length; ) o += writeSync(1, b, o); }
