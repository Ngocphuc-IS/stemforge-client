import assert from "node:assert/strict";
import { test } from "node:test";
import { TrackPreview } from "../src/audio/TrackPreview.js";

const flush = () => new Promise(resolve => setImmediate(resolve));
const track = (id = "a", count = 4) => ({
  _id: id, isPublic: true,
  stems: Array.from({ length: count }, (_, i) => ({ audioUrl: "https://audio.example/" + id + "/" + i, duration: 20 })),
});
class Media extends EventTarget {
  src = "";
  paused = true;
  ended = false;
  seeking = false;
  currentTime = 0;
  autoReady = true;
  playError = null;
  playWait = null;
  playCount = 0;
  load() { if (this.src && this.autoReady) queueMicrotask(() => this.dispatchEvent(new Event("canplay"))); }
  async play() {
    this.playCount++;
    if (this.playError) throw this.playError;
    if (this.playWait) await this.playWait;
    this.paused = false;
    this.ended = false;
  }
  pause() { this.paused = true; }
  removeAttribute(name) { if (name === "src") this.src = ""; }
}
function fixture(t, prepare = () => {}) {
  const media = [];
  const preview = new TrackPreview(() => { const item = new Media(); prepare(item, media.length); media.push(item); return item; });
  t.after(() => preview.stop());
  return { preview, media };
}
test("only the selected public Track loops its first 20 seconds anonymously without recreating sources", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { preview, media } = fixture(t);
  assert.equal(media.length, 0);
  preview.select(track());
  await flush();
  assert.equal(preview.getSnapshot().status, "playing");
  assert.equal(media.length, 4);
  for (const item of media) {
    assert.equal(item.crossOrigin, "anonymous");
    assert.equal(item.currentTime, 0);
    assert.equal(item.paused, false);
  }
  for (let cycle = 2; cycle <= 4; cycle++) {
    media.forEach(item => { item.currentTime = 19; });
    t.mock.timers.tick(20_000); await flush();
    assert.equal(preview.getSnapshot().status, "playing");
    assert.equal(media.length, 4);
    assert.ok(media.every(item => !item.paused && item.currentTime === 0 && item.playCount === cycle));
  }
  preview.stop();
  assert.ok(media.every(item => item.paused && item.src === ""));
});
test("switching records releases the old sources; selecting again starts from zero", async t => {
  const { preview, media } = fixture(t);
  preview.select(track("a", 1)); await flush();
  media[0].currentTime = 8;
  preview.select(track("b", 1)); await flush();
  assert.equal(media[0].src, "");
  assert.equal(media[0].paused, true);
  assert.equal(preview.getSnapshot().trackId, "b");
  preview.select(track("a", 1)); await flush();
  assert.equal(media[2].currentTime, 0);
});
test("leaving during metadata loading cancels readiness and cannot play a late canplay", async t => {
  const { preview, media } = fixture(t, item => { item.autoReady = false; });
  preview.select(track());
  preview.stop();
  media.forEach(item => item.dispatchEvent(new Event("canplay")));
  await flush();
  assert.equal(preview.getSnapshot().status, "idle");
  assert.ok(media.every(item => item.paused && item.src === ""));
});
test("late play resolutions cannot resurrect a previous record or an unmounted preview", async t => {
  let resolve;
  const wait = new Promise(done => { resolve = done; });
  const { preview, media } = fixture(t, (item, index) => { if (!index) item.playWait = wait; });
  preview.select(track("old", 1)); await flush();
  preview.select(track("new", 1)); await flush();
  resolve(); await flush();
  assert.equal(media[0].paused, true);
  assert.equal(media[0].src, "");
  assert.equal(preview.getSnapshot().trackId, "new");
  preview.stop();
  assert.ok(media.every(item => item.paused && !item.src));
});
test("autoplay denial is an explicit recoverable state and never falls back to muted playback", async t => {
  const { preview, media } = fixture(t, (item, index) => {
    if (!index) item.playError = new DOMException("User activation required", "NotAllowedError");
  });
  preview.select(track("a", 1)); await flush();
  assert.equal(preview.getSnapshot().status, "blocked");
  assert.ok(media.every(item => item.paused && !item.src));
  preview.select(track("a", 1)); await flush();
  assert.equal(preview.getSnapshot().status, "playing");
  assert.equal(media[1].volume, 0.55);
});
test("a failed stem stops the entire preview without leaving a partial mix running", async t => {
  const { preview, media } = fixture(t);
  preview.select(track()); await flush();
  media[2].dispatchEvent(new Event("error"));
  assert.equal(preview.getSnapshot().status, "error");
  assert.ok(media.every(item => item.paused && !item.src));
});
test("readiness timeout releases every source and listener", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { preview, media } = fixture(t, item => { item.autoReady = false; });
  preview.select(track());
  t.mock.timers.tick(12_000); await flush();
  assert.equal(preview.getSnapshot().status, "error");
  assert.ok(media.every(item => item.paused && !item.src));
  media.forEach(item => item.dispatchEvent(new Event("canplay")));
  await flush();
  assert.equal(preview.getSnapshot().status, "error");
});
test("private, malformed and non-HTTPS sources never create media elements", t => {
  const { preview, media } = fixture(t);
  for (const candidate of [{ ...track(), isPublic: false }, track("a", 0), track("a", 5),
    { ...track(), stems: [{ audioUrl: "http://audio.example/a" }] }]) {
    preview.select(candidate);
    assert.equal(preview.getSnapshot().status, "error");
  }
  assert.equal(media.length, 0);
});
test("a media factory failure still tears down previously created sources", async t => {
  let made = 0;
  const item = new Media();
  const preview = new TrackPreview(() => { if (made++) throw new Error("No decoder"); return item; });
  t.after(() => preview.stop());
  preview.select(track()); await flush();
  assert.equal(preview.getSnapshot().status, "error");
  assert.equal(item.paused, true);
  assert.equal(item.src, "");
});
test("stream timing wraps at 20 seconds and corrects drift against the longest stem", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { preview, media } = fixture(t);
  preview.select(track()); await flush();
  media[0].currentTime = 7;
  media[1].currentTime = 6;
  t.mock.timers.tick(200);
  assert.equal(media[1].currentTime, 7);
  media[0].currentTime = 20;
  t.mock.timers.tick(200); await flush();
  assert.equal(preview.getSnapshot().status, "playing");
  assert.ok(media.every(item => item.currentTime === 0 && item.playCount === 2));
});

test("a play promise that never settles has a bounded startup deadline", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { preview, media } = fixture(t, item => { item.playWait = new Promise(() => {}); });
  preview.select(track()); await flush();
  t.mock.timers.tick(12_000); await flush();
  assert.equal(preview.getSnapshot().status, "error");
  assert.ok(media.every(item => item.paused && !item.src));
});

test("a slower play acknowledgement cannot extend the first 20-second cycle", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  let resolve;
  const delayed = new Promise(done => { resolve = done; });
  const { preview, media } = fixture(t, (item, index) => { if (index === 1) item.playWait = delayed; });
  preview.select(track("a", 2)); await flush();
  t.mock.timers.tick(11_000);
  resolve(); await flush();
  t.mock.timers.tick(9_000); await flush();
  assert.equal(preview.getSnapshot().status, "playing");
  assert.ok(media.every(item => item.playCount === 2 && item.currentTime === 0));
});

test("Tracks shorter than 20 seconds loop at their actual duration without cutting off other stems early", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { preview, media } = fixture(t, (item, index) => { item.duration = index ? 8 : 3; });
  preview.select(track("short", 2)); await flush();
  media[0].ended = true;
  media[0].currentTime = 3;
  media[1].currentTime = 4;
  t.mock.timers.tick(200);
  assert.equal(media[1].playCount, 1);
  t.mock.timers.tick(7_800); await flush();
  assert.equal(preview.getSnapshot().status, "playing");
  assert.ok(media.every(item => item.playCount === 2 && item.currentTime === 0));
});
test("a delayed acknowledgement during a later loop cannot restart audio after leaving", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  let resolve;
  const delayed = new Promise(done => { resolve = done; });
  const { preview, media } = fixture(t);
  preview.select(track("a", 1)); await flush();
  media[0].playWait = delayed;
  t.mock.timers.tick(20_000); await flush();
  assert.equal(media[0].playCount, 2);
  preview.stop();
  resolve(); await flush();
  assert.equal(preview.getSnapshot().status, "idle");
  assert.equal(media[0].paused, true);
  assert.equal(media[0].src, "");
  t.mock.timers.tick(60_000); await flush();
  assert.equal(media[0].playCount, 2);
});
