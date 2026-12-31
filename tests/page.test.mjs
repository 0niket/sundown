// Opens the one file in a real Chrome. Set CHROME to override its path.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { launch } from "../tools/chrome.mjs";
const file = new URL("../index.html", import.meta.url).pathname;

test("the same file is a web page: Chrome plays exactly what the module computes", async () => {
  const seen = [], server = createServer((q, r) => { seen.push(q.url); r.writeHead(200, { "content-type": "text/html" }).end(readFileSync(file)); }).listen(0);
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForTimeout(1500);
    // What is on the canvas, as a digest, and when we looked.
    const shot = () => page.evaluate(async () => { const c = document.querySelector("canvas"), at = performance.now(), d = await crypto.subtle.digest("SHA-256", c.getContext("2d").getImageData(0, 0, 512, 512).data); return [at, [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("")]; });
    const { f, m } = (await WebAssembly.instantiate(readFileSync(file))).instance.exports;
    /** The tick whose frame, computed here, is exactly the picture on screen. Looks back up to 0.8 s from the clock. */
    const tick = ([at, digest]) => { const now = Math.floor(at / 16); for (let t = now + 1; t > now - 50 && t >= 0; t--) { f(t); if (createHash("sha256").update(new Uint8Array(m.buffer, 0, 1048576)).digest("hex") === digest) return t; } return -1; };
    const a = await shot(); await page.waitForTimeout(300); const b = await shot();
    assert.deepEqual(errors, []);
    const ta = tick(a), tb = tick(b); assert.ok(ta >= 0 && tb > ta, `ticks on screen: ${ta}, then ${tb}`);
    // The story must take under 45 s on any device, so it has to follow the clock, not count timer calls.
    await page.evaluate(() => { const end = performance.now() + 1500; while (performance.now() < end); }); // a stall, as on a slow phone
    await page.waitForTimeout(200);
    const late = await shot(), tl = tick(late); assert.ok(tl >= 0, `after a stall, the picture is over 0.8 s behind the clock`);
    assert.ok(2048 * 16 < 45000);
    const box = await page.locator("canvas").boundingBox();
    assert.ok(box.width > 340 && box.x >= 0 && box.x + box.width <= 390, `canvas ${JSON.stringify(box)} on a 390 px phone`);
    assert.ok(seen.every((u) => u === "/" || u === "/favicon.ico"), `requests ${seen}`);
  } finally { await browser.close(); server.close(); }
});
