// Opens index.html in real Chrome at phone size, lets it play in real time, and screenshots it as the story goes by.
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const { chromium } = createRequire(execSync("npm root -g", { encoding: "utf8" }).trim() + "/")("playwright");
const root = new URL("..", import.meta.url).pathname;
const server = createServer((q, r) => r.writeHead(200, { "content-type": "text/html" }).end(readFileSync(root + "index.html"))).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 420 }, deviceScaleFactor: 2 });
const errors = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && !/favicon/.test(m.text() + m.location().url) && errors.push(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const start = Date.now(), log = [];
for (const [name, s] of [["1-boat-arrives", 3], ["2-golden-hour", 8], ["3-boat-meets-sun", 12.5], ["4-dusk", 16], ["5-night-falls", 19.5], ["6-firecrackers", 21.5], ["7-finale", 28]]) {
  await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - start)));
  await page.screenshot({ path: `${root}evidence/${name}.png` }); log.push(`${name}: ${((Date.now() - start) / 1000).toFixed(1)} s after load`);
}
// One full loop by the clock: the picture 32.768 s apart must be the same tick.
const at = async () => page.evaluate(() => { const c = document.querySelector("canvas").getContext("2d").getImageData(0, 0, 256, 256).data; let h = 0; for (const v of c) h = (h * 31 + v) | 0; return [performance.now(), h]; });
const first = new Map(), t0 = Date.now(); let loop = 0;
while (!loop && Date.now() - t0 < 45000) { const [t, h] = await at(); if (first.has(h) && t - first.get(h) > 1000) loop = t - first.get(h); else if (!first.has(h)) first.set(h, t); }
log.push(`measured loop: ${(loop / 1000).toFixed(2)} s`);
console.log(log.join("\n") + `\npage errors: ${errors.length} ${errors}\nChrome ${browser.version()}`);
await browser.close(); server.close();
