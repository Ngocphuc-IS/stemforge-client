import assert from "node:assert/strict";
import { test } from "node:test";
import { createListeningSession } from "../src/lib/listeningSession.js";
import { decodeSharedMix } from "../src/lib/sharedMix.js";

const track = { _id: "1234567890abcdef12345678", title: "A private song", audioUrl: "not-stored", owner: "not-stored" };
const state = {
  status: "ready", duration: 45, masterVolume: .63,
  loop: { start: 10, end: 20, enabled: true },
  stems: [{ id: "111111111111111111111111", volume: .31, muted: true, solo: true }],
};
const engine = { getSnapshot: () => state, currentTime: 13.25 };
test("remembers only one Track, exact settings and live position without persisting audio or credentials", () => {
  const store = createListeningSession();
  store.save(0, track, engine);
  const saved = store.read(0, track._id);
  assert.equal(saved.position, 13.25);
  const mix = decodeSharedMix(saved.mixToken);
  assert.equal(mix.masterVolume, .63);
  assert.deepEqual(mix.loop, state.loop);
  assert.deepEqual(mix.stems.get(state.stems[0].id), { volume: .31, muted: true, solo: true });
  assert.deepEqual(Object.keys(saved).sort(), ["mixToken", "position", "scope", "title", "trackId"]);
  const next = { ...track, _id: "222222222222222222222222" };
  store.save(0, next, engine);
  assert.equal(store.read(0, track._id), null);
});
test("an account switch clears the entry and a late old cleanup cannot repopulate it", () => {
  const store = createListeningSession();
  store.save(0, track, engine);
  store.setScope(1);
  assert.equal(store.getSnapshot(), null);
  store.save(0, track, engine);
  assert.equal(store.getSnapshot(), null);
  store.save(1, track, engine);
  assert.equal(store.read(0, track._id), null);
  assert.equal(store.read(1, track._id).title, track.title);
});
test("an unavailable Track can invalidate only the matching account's entry", () => {
  const store = createListeningSession();
  store.save(0, track, engine);
  store.forget(1, track._id);
  assert.ok(store.getSnapshot());
  store.forget(0, "333333333333333333333333");
  assert.ok(store.getSnapshot());
  store.forget(0, track._id);
  assert.equal(store.getSnapshot(), null);
});
test("incomplete, invalid and failed audio cannot overwrite a previously usable mixer", () => {
  const store = createListeningSession();
  store.save(0, track, engine);
  const original = store.getSnapshot();
  for (const next of [{ ...state, status: "loading" }, { ...state, duration: 0 },
    { ...state, stems: [] }, { ...state, stems: [{ ...state.stems[0], error: "Failed" }] }]) {
    store.save(0, track, { currentTime: 3, getSnapshot: () => next });
    assert.equal(store.getSnapshot(), original);
  }
  store.save(0, { ...track, _id: "wrong" }, engine);
  assert.equal(store.getSnapshot(), original);
});
test("subscribers receive updates and can unsubscribe without affecting saved state", () => {
  const store = createListeningSession();
  let changes = 0;
  const unsubscribe = store.subscribe(() => changes++);
  store.save(0, track, engine);
  unsubscribe();
  store.setScope(1);
  assert.equal(changes, 1);
});
