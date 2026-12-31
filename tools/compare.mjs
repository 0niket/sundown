// Run the native program and the web version on this machine. Compare every picture, then time both, taking turns.
import { spawn, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cpus } from "node:os";
const root = new URL("..", import.meta.url).pathname, HEAD = 69, SIZE = HEAD + 1048576;
const { f, m } = (await WebAssembly.instantiate(readFileSync(root + "index.html"))).instance.exports;
const os = readFileSync("/etc/os-release", "utf8").match(/PRETTY_NAME="(.*)"/)[1];
console.log(`${os}, ${process.arch}, ${cpus()[0].model}, Node ${process.version}\nsundown: ${readFileSync(root + "sundown").length} bytes; index.html: ${readFileSync(root + "index.html").length} bytes`);
const child = spawn(root + "sundown", { stdio: ["ignore", "pipe", "inherit"] }), pic = Buffer.alloc(SIZE); let have = 0, n = 0, worst = [Infinity, 0], exact = 0, same = 0, far = 0;
for await (let c of child.stdout) while (c.length) {
  const k = c.copy(pic, have); have += k; c = c.subarray(k); if (have < SIZE) continue;
  f(2 * n); const w = new Uint8Array(m.buffer, 0, 1048576); let e = 0;
  for (let i = 0; i < w.length; i++) if ((i & 3) !== 3) { const d = Math.abs(w[i] - pic[HEAD + i]); e += d * d; if (d === 0) same++; else if (d > 8) far++; }
  const p = 10 * Math.log10(65025 / (e / 786432)); if (!e) exact++; if (p < worst[0]) worst = [p, 2 * n]; n++; have = 0;
}
const all = n * 786432;
console.log(`${n} pictures compared: ${exact} identical, and the least alike has a PSNR of ${worst[0].toFixed(1)} dB (tick ${worst[1]})\ncolour values: ${(100 * same / all).toFixed(2)}% identical, ${(100 * far / all).toFixed(3)}% more than 8 of 255 apart`);
const native = [], web = [];
for (let r = 0; r < 3; r++) {
  let a = performance.now(); execFileSync(root + "sundown", { stdio: ["ignore", "ignore", "inherit"] }); native.push(performance.now() - a);
  a = performance.now(); for (let t = 0; t < 2048; t += 2) f(t); web.push(performance.now() - a);
}
const show = (name, v) => { v.sort((a, b) => a - b); console.log(`${name}: ${(v[1] / 1024).toFixed(1)} ms a picture, median of 3 runs of 1,024 pictures (${(v[0] / 1024).toFixed(1)} to ${(v[2] / 1024).toFixed(1)})`); };
show("native, run by Linux ", native); show("WebAssembly, in Node", web);
