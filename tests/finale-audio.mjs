import { items } from "../src/content/card.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const url = process.argv[2];
const server = url
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4194, strictPort: true },
    });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const sound of [true, false]) {
    const p = await browser.newPage({ reducedMotion: "no-preference" });
    p.setDefaultTimeout(10000);
    await p.addInitScript(
      ({ items, sound }) => {
        localStorage.setItem(
          "Pres3128763:progress:v1",
          JSON.stringify({
            version: 1,
            scene: "box",
            placed: items,
            opened: true,
            sound,
          }),
        );
        window.events = [];
        const proto = AudioBufferSourceNode.prototype;
        const start = proto.start;
        proto.start = function (...args) {
          if (this.buffer.duration > 3) {
            window.events.push("start");
            this.addEventListener("ended", () => window.events.push("end"));
          }
          return start.apply(this, args);
        };
      },
      { items, sound },
    );
    await p.goto(url || "http://127.0.0.1:4194/Pres3128763/");
    const events = () => p.evaluate(() => window.events);
    await p.click("#pouch");
    for (let i = 0; i < 4; i++) {
      assert.deepEqual(await events(), []);
      await p.click(".yes");
    }
    await p.waitForSelector(".burst:not(.waiting)");
    if (sound) await p.waitForFunction(() => window.events.length === 1);
    assert.deepEqual(await events(), sound ? ["start"] : []);
    await p.click(".replay");
    await p.waitForSelector(".burst:not(.waiting)");
    if (sound) await p.waitForFunction(() => window.events.length === 3);
    await p.click(".finish");
    if (sound) await p.waitForFunction(() => window.events.length === 4);
    assert.deepEqual(
      await events(),
      sound ? ["start", "end", "start", "end"] : [],
    );
    console.log("Finale sound", sound, "passed");
    await p.close();
  }
} finally {
  await browser.close();
  await server?.close();
}
