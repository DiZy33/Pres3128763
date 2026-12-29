import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { items, photos, notes, keeps, strip } from "../src/content/card.ts";
import { letter } from "../src/content/letter.ts";
test("catalog and metadata", async () => {
  assert.equal(new Set(items).size, items.length);
  assert.equal(Object.keys(notes).length, 6);
  assert.equal(new Set(letter.map((p) => p.id)).size, letter.length);
  assert.ok(letter.every((p) => p.text.trim()));
  assert.ok(strip.length >= 4 && strip.every((id) => photos[id]));
  assert.ok(items.every((id) => !strip.includes(id)));
  assert.equal(items.length, 12);
  for (const id of [
    "dyson",
    "labubu",
    "turkey",
    "iphone",
    "croissant",
    "rosebud",
  ])
    assert.ok(items.includes(id));
  for (const id of [...strip, ...items]) {
    if (photos[id]) {
      for (const suffix of ["", "-sm"]) {
        const m = await sharp(
          "public/photos/" + id + suffix + ".webp",
        ).metadata();
        assert.ok(!m.exif && !m.xmp && !m.iptc && m.width > 0);
      }
    } else {
      assert.ok(keeps[id].wish.trim());
      await sharp("public/art/" + id + ".webp").metadata();
    }
  }
});
