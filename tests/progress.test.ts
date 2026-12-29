import test from "node:test";
import assert from "node:assert/strict";
import { normalize, close } from "../src/progress.ts";
test("restore only valid objects", () => {
  assert.equal(normalize(null).scene, "intro");
  const s = normalize({
    version: 1,
    scene: "box",
    active: "p01",
    placed: ["p02", "old", "p02"],
    sound: false,
  });
  assert.equal(s.active, "p01");
  assert.equal(s.sound, false);
  assert.deepEqual(close(close(s)).placed, ["p02", "p01"]);
  assert.equal(normalize({ ...s, scene: "bouquet" }).active, null);
});
test("unfold once", () => {
  const s = normalize({ version: 1, scene: "bouquet", active: "R2" });
  assert.deepEqual(close(s).readNotes, ["R2"]);
  assert.deepEqual(close({ ...close(s), active: "R2" }).readNotes, ["R2"]);
});
