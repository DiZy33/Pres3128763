import { items } from "../src/content/card.ts";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = process.argv[2]
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4192, strictPort: true },
    });
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const [width, height] of [
    [1024, 768],
    [390, 844],
    [1440, 900],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(5000);
    const click = (sel) => p.click(sel);
    const check = (sel) => p.waitForSelector(sel);
    const state = () =>
      p.evaluate(() =>
        JSON.parse(localStorage.getItem("Pres3128763:progress:v1")),
      );
    await p.goto(process.argv[2] || "http://127.0.0.1:4192/Pres3128763/");
    await click(".sound");
    await click(".start");
    await click(".gift.box");
    await check(".fan");
    assert.equal(await p.locator(".fan button").count(), items.length);
    for (const id of items) await p.locator("#" + id).click({ trial: true });
    await p.mouse.move(0, 0);
    const before = await p.locator("#dyson").boundingBox();
    await click("#p07");
    await p.reload();
    await check(".viewer .tall");
    await click(".dismiss");
    await click("#p07");
    await p.keyboard.press("Escape");
    assert.deepEqual((await state()).placed, ["p07"]);
    assert.deepEqual(await p.locator("#dyson").boundingBox(), before);
    const total = items.length;
    for (let i = 0; i < total - 1; i++) {
      assert.equal(await p.locator("#pouch").count(), 0);
      await click(".fan button");
      await click(".dismiss");
    }
    assert.equal(await p.locator(".collection button").count(), total);
    await click("#pouch");
    await click(".yes");
    await p.reload();
    await check(".yes");
    assert.equal((await state()).step, 1);
    await click(".cancel");
    await click("#pouch");
    for (let i = 0; i < 4; i++) {
      assert.equal((await state()).step, i);
      await click(".yes");
    }
    await check(".dancer");
    await click(".replay");
    await check(".burst:not(.waiting) .dancer");
    assert.ok(await p.locator(".dancer").evaluate((el) => el.naturalWidth > 0));
    assert.equal((await state()).finished, true);
    await click(".finish");
    assert.equal((await state()).placed.length, total);
    await click("#pouch");
    await check(".dancer");
    await p.keyboard.press("Escape");
    await click(".back");
    await click(".gift.bouquet");
    await click("#R2");
    await p.reload();
    await check(".wish");
    await p.goBack();
    await check(".flat");
    for (const id of ["L3", "R3", "L1", "R2", "L2", "R1"]) {
      await click("#" + id);
      await click(".dismiss");
    }
    assert.equal(await p.locator(".flat").count(), 6);
    await click(".back");
    await click(".gift.letter");
    await click(".mail");
    const scroll = (pos) =>
      p.locator(".prose").evaluate((el, n) => (el.scrollTop = n), pos);
    await scroll(135);
    await p.waitForTimeout(140);
    const top = await p.locator(".prose").evaluate((el) => el.scrollTop);
    await p.reload();
    await check(".prose");
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(120);
    const next = await p.locator(".prose").evaluate((el) => el.scrollTop);
    assert.ok(Math.abs(next - top) < 30, "scroll " + top + " -> " + next);
    await scroll(20000);
    await p.waitForTimeout(100);
    await click(".back");
    await p.reload();
    await check(".gifts");
    assert.equal(await p.locator("label span").count(), 3);
    assert.equal((await state()).sound, false);
    await click(".restart");
    await check(".start");
    await p.reload();
    await check(".start");
    const fresh = await state();
    assert.equal(fresh.scene, "intro");
    assert.equal(fresh.sound, false);
    assert.deepEqual(fresh.placed, []);
    assert.deepEqual(fresh.readNotes, []);
    assert.equal(fresh.finished, false);
    assert.equal(fresh.letterSeen, false);
    await click(".start");
    await check(".restart");
    assert.equal(await p.locator("label span").count(), 0);
    console.log(width, "passed", top, next);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
