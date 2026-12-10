import test from "node:test";
import assert from "node:assert/strict";
import { REEL_INTRO, reelProgress, selectedRecord, reelScrollOffset } from "../src/lib/exploreReel.js";

test("Explore initially has an empty center with the first record one slot to the right", () => {
  const position = reelProgress(0, 600, 6);
  assert.equal(position, REEL_INTRO);
  assert.equal(selectedRecord(position), -1);
  assert.equal(0 - position, 1);
});
test("entering from Home and scrolling through the intro cannot select or preview a Track early", () => {
  for (const offset of [-1000, 0, 200, 300, 599]) {
    const position = reelProgress(offset, 600, 6);
    assert.equal(selectedRecord(position), -1);
  }
});
test("the first full step centers Track zero; later selections retain existing rounding", () => {
  assert.equal(reelProgress(600, 600, 6), 0);
  assert.equal(selectedRecord(reelProgress(600, 600, 6)), 0);
  assert.equal(selectedRecord(reelProgress(901, 600, 6)), 1);
});
test("extra scroll travel keeps the final Track fully reachable without a phantom end record", () => {
  assert.equal(reelProgress(3600, 600, 6), 5);
  assert.equal(selectedRecord(reelProgress(9000, 600, 6)), 5);
});
test("a one-Track list still gets its entrance, while empty lists stay unselected", () => {
  assert.equal(reelProgress(0, 600, 1), -1);
  assert.equal(reelProgress(600, 600, 1), 0);
  assert.equal(reelProgress(1000, 600, 0), -1);
  assert.equal(reelProgress(1000, 0, 6), -1);
});
test("restoring each real Track accounts for the intro and retains its original index", () => {
  assert.equal(reelScrollOffset(REEL_INTRO, 600), 0);
  for (let index = 0; index < 6; index++) {
    const offset = reelScrollOffset(index, 600);
    assert.equal(reelProgress(offset, 600, 6), index);
    assert.equal(selectedRecord(reelProgress(offset, 600, 6)), index);
  }
});
test("mobile/desktop step changes preserve the selected record when restoring", () => {
  for (const step of [310, 612, 680]) {
    assert.equal(reelProgress(reelScrollOffset(2, step), step, 6), 2);
    assert.equal(reelProgress(reelScrollOffset(-1, step), step, 6), -1);
  }
});

test("integer browser scroll rounding still selects the centered first record", () => {
  for (const offset of [599.6, 600, 600.4]) {
    assert.equal(reelProgress(offset, 600, 3), 0);
    assert.equal(selectedRecord(reelProgress(offset, 600, 3)), 0);
  }
});
