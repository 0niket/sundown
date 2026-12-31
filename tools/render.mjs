// Lab equipment: render frames of beach.wasm to a PNG contact sheet. Reads bytes, never writes the program.
// node tools/render.mjs out.png scale cols t1 t2 ...
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";
const [out, scale, cols, ...ts] = process.argv.slice(2);
const S = +scale, C = +cols, R = Math.ceil(ts.length / C), W = 512 * S * C, H = 512 * S * R;
const { instance } = await WebAssembly.instantiate(readFileSync(new URL("../index.html", import.meta.url)));
const { f, m } = instance.exports, raw = Buffer.alloc((W * 3 + 1) * H);
ts.forEach((t, k) => {
  f(+t);
  const p = new Uint8Array(m.buffer), ox = (k % C) * 512 * S, oy = Math.floor(k / C) * 512 * S;
  for (let y = 0; y < 512 * S; y++) for (let x = 0; x < 512 * S; x++) {
    const a = (Math.floor(y / S) * 512 + Math.floor(x / S)) * 4, o = (oy + y) * (W * 3 + 1) + 1 + (ox + x) * 3;
    raw[o] = p[a]; raw[o + 1] = p[a + 1]; raw[o + 2] = p[a + 2];
  }
});
const chunk = (n, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(n, 4); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const h = Buffer.alloc(13); h.writeUInt32BE(W); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", h), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
