// Opens the one file in a real Chrome. Needs Playwright (global is fine) and Chrome; set CHROME to override the path.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const { chromium } = createRequire(execSync("npm root -g", { encoding: "utf8" }).trim() + "/")("playwright");
const file = new URL("../index.html", import.meta.url).pathname;

test("the same file is a web page: Chrome plays exactly what the module computes", async () => {
  const seen = [], server = createServer((q, r) => { seen.push(q.url); r.writeHead(200, { "content-type": "text/html" }).end(readFileSync(file)); }).listen(0);
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForTimeout(700);
    const shot = () => page.evaluate(() => { const c = document.querySelector("canvas"); return [...c.getContext("2d").getImageData(0, 0, 256, 256).data]; });
    const a = Buffer.from(await shot()); await page.waitForTimeout(300); const b = Buffer.from(await shot());
    assert.deepEqual(errors, []);
    const { f, m } = (await WebAssembly.instantiate(readFileSync(file))).instance.exports;
    const tick = (px) => { for (let t = 0; t < 2048; t++) { f(t); if (px.equals(Buffer.from(m.buffer, 0, 262144))) return t; } return -1; };
    const ta = tick(a), tb = tick(b);
    assert.ok(ta >= 0 && tb > ta, `ticks on screen: ${ta}, then ${tb}`);
    // The story must take under 45 s on any device, so it has to follow the clock, not count timer calls.
    const clock = await page.evaluate(() => performance.now()), c = Buffer.from(await shot()), tc = tick(c);
    assert.ok(Math.abs(tc - clock / 16) < 12, `tick ${tc} at ${clock.toFixed(0)} ms`);
    await page.evaluate(() => { const end = performance.now() + 1500; while (performance.now() < end); }); // a stall, as on a slow phone
    await page.waitForTimeout(60);
    const late = await page.evaluate(() => performance.now()), td = tick(Buffer.from(await shot()));
    assert.ok(Math.abs(td - late / 16) < 12, `after a stall: tick ${td} at ${late.toFixed(0)} ms, so the loop would run long`);
    assert.ok(2048 * 16 < 45000);
    const box = await page.locator("canvas").boundingBox();
    assert.ok(box.width > 340 && box.x >= 0 && box.x + box.width <= 390, `canvas ${JSON.stringify(box)} on a 390 px phone`);
    assert.ok(seen.every((u) => u === "/" || u === "/favicon.ico"), `requests ${seen}`);
  } finally { await browser.close(); server.close(); }
});
