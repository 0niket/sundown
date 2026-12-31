// Time per frame in real Chrome, by scene.
import { readFileSync } from "node:fs";
import { launch } from "./chrome.mjs";
const b64 = readFileSync(new URL("../index.html", import.meta.url)).toString("base64"), browser = await launch(), page = await browser.newPage();
console.log(await page.evaluate(async (b64) => {
  const { f } = (await WebAssembly.instantiate(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))).instance.exports, out = [];
  let s = performance.now(); f(0); out.push(`first frame ${(performance.now() - s).toFixed(0)} ms`); for (let i = 0; i < 120; i++) f(i * 17);
  for (const [name, a] of [["day", 200], ["sunset", 750], ["show", 1500]]) { const ms = []; for (let i = 0; i < 60; i++) { s = performance.now(); f(a + i * 4); ms.push(performance.now() - s); } ms.sort((p, q) => p - q); out.push(`${name} ${ms[30].toFixed(1)} ms`); }
  return out.join(", ");
}, b64), "in Chrome", browser.version()); await browser.close();
