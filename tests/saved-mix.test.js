import { test } from "node:test";
import assert from "node:assert/strict";
import { snapshotFromMixer, savedSnapshotToMix, sameSettings, createMixIntentStore, confirmsMixWrite, hasMixChanges } from "../src/lib/savedMix.js";
import { MixerEngine } from "../src/audio/MixerEngine.js";
const id = n => n.toString(16).padStart(24, "0");
const snapshot = () => ({ version: 1, masterVolume: .65, stems: [
  { stemId: id(1), volume: .2, muted: true, solo: true }, { stemId: id(2), volume: .8, muted: false, solo: false },
], loop: { start: 3, end: 9, enabled: true } });
test("serialize current ready mixer without URLs/audio and preserve independent mute/solo", () => {
  const value = snapshot();
  const state = { status: "ready", duration: 20, masterVolume: value.masterVolume,
    stems: value.stems.map(s => ({ id: s.stemId, ...s, url: "https://example.invalid/audio", buffer: "must not serialize" })), loop: value.loop };
  assert.deepEqual(snapshotFromMixer(state), value);
  const round = savedSnapshotToMix(value);
  assert.equal(round.stems.get(id(1)).muted, true); assert.equal(round.stems.get(id(1)).solo, true);
  assert.equal(JSON.stringify(value).includes("https"), false);
  assert.equal(snapshotFromMixer({ ...state, status: "loading" }), null);
  assert.equal(snapshotFromMixer({ ...state, stems: [{ ...state.stems[0], error: "decode failure" }] }), null);
});
for (const [name, patch] of [
  ["version", { version: 2 }], ["volume", { masterVolume: -1 }], ["infinite gain", { masterVolume: Infinity }],
  ["null channel", { stems: [null] }], ["empty channels", { stems: [] }], ["extra channels", { stems: Array.from({ length: 5 }, (_, i) => ({ ...snapshot().stems[0], stemId: id(i + 1) })) }],
  ["duplicate IDs", { stems: [snapshot().stems[0], snapshot().stems[0]] }],
  ["invalid stem ID", { stems: [{ ...snapshot().stems[0], stemId: "bad" }] }],
  ["nonboolean mute", { stems: [{ ...snapshot().stems[0], muted: "false" }] }],
  ["out of range gain", { stems: [{ ...snapshot().stems[0], volume: 2 }] }],
  ["partial enabled loop", { loop: { start: 3, end: null, enabled: true } }],
  ["reversed loop", { loop: { start: 9, end: 3, enabled: true } }],
  ["unanchored end", { loop: { start: null, end: 9, enabled: false } }],
  ["negative marker", { loop: { start: -1, end: 9, enabled: true } }],
]) test("saved mixer input rejects " + name, () => assert.equal(savedSnapshotToMix({ ...snapshot(), ...patch }), null));
test("disabled and partial loop markers remain usable", () => {
  assert.deepEqual(savedSnapshotToMix({ ...snapshot(), loop: { start: 3, end: null, enabled: false } }).loop, { start: 3, end: null, enabled: false });
  assert.equal(savedSnapshotToMix({ ...snapshot(), loop: { start: null, end: null, enabled: false } }).loop, null);
});
test("settings reconciliation is independent of JSON field/channel ordering but detects changes", () => {
  const a = snapshot(), b = snapshot();
  b.stems.reverse(); b.loop = { enabled: true, end: 9, start: 3 };
  assert.equal(sameSettings(a, b), true);
  b.stems[0].muted = true; assert.equal(sameSettings(a, b), false);
  assert.equal(sameSettings(a, null), false);
});
test("save intent freezes the first body across reopening/retry and is scoped to the current session", () => {
  const store = createMixIntentStore(); store.setScope(1);
  const input = { body: snapshot(), startedAt: 1 };
  const saved = store.keep(1, id(99), input); input.body.masterVolume = .1;
  assert.equal(saved.body.masterVolume, .65);
  assert.equal(store.keep(1, id(99), { body: "new form" }), saved);
  assert.equal(store.read(1, id(99)), saved);
  store.setScope(2); assert.equal(store.read(1, id(99)), null);
  assert.equal(store.keep(1, id(99), saved), null);
  store.keep(2, id(99), { body: "account B" });
  store.clear(1, id(99)); assert.equal(store.read(2, id(99)).body, "account B");
  store.clear(2, id(99)); assert.equal(store.read(2, id(99)), null);
});
class Context {
  sampleRate = 8000; currentTime = 0; state = "running";
  createGain() { return { gain: { value: 0, setTargetAtTime(value) { this.value = value; } }, connect() {}, disconnect() {} }; }
  createBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { numberOfChannels: channels, sampleRate: rate, length, duration: length / rate,
      getChannelData(i) { return data[i]; }, copyToChannel(a, i) { data[i].set(a); } };
  }
  async decodeAudioData() { return this.createBuffer(1, 20 * this.sampleRate, this.sampleRate); }
  createBufferSource() { return { connect() {}, disconnect() {}, start() {}, stop() {} }; }
  async resume() { this.state = "running"; }
  async close() { this.state = "closed"; }
}
test("real mixer engine restores saved volumes/mute/solo/loop paused; seeking and Share Mix still work", async t => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
  const previous = globalThis.window; globalThis.window = { AudioContext: Context };
  const engine = new MixerEngine(); t.after(async () => { await engine.destroy(); globalThis.window = previous; });
  const config = snapshot();
  await engine.load(config.stems.map((s, i) => ({ id: s.stemId, name: "Stem " + i, url: "https://example.invalid/" + i })), savedSnapshotToMix(config));
  const state = engine.getSnapshot();
  assert.equal(state.mixRestored, true); assert.equal(state.playing, false);
  assert.deepEqual(snapshotFromMixer(state), config); assert.equal(engine.currentTime, 3);
  engine.seek(5); assert.equal(engine.currentTime, 5);
  const { encodeSharedMix, decodeSharedMix } = await import("../src/lib/sharedMix.js");
  assert.ok(decodeSharedMix(encodeSharedMix(engine.getSnapshot())));
});

test("write reconciliation requires the correct source/mix and a newer revision for an update", () => {
  const mix = { _id: id(44), trackId: id(99), revision: 2, title: "Saved", snapshot: snapshot() };
  const attempt = { kind: "update", mixId: id(44), body: { title: "Saved", snapshot: snapshot(), revision: 1 } };
  assert.equal(confirmsMixWrite(mix, attempt, id(99)), true);
  assert.equal(confirmsMixWrite({ ...mix, revision: 1 }, attempt, id(99)), false);
  assert.equal(confirmsMixWrite({ ...mix, _id: id(45) }, attempt, id(99)), false);
  assert.equal(confirmsMixWrite(mix, attempt, id(98)), false);
  assert.equal(confirmsMixWrite({ ...mix, title: "Changed elsewhere" }, attempt, id(99)), false);
  assert.equal(confirmsMixWrite(mix, { kind: "create", body: attempt.body }, id(99)), true);
});

test("unsaved indicator ignores playback position and detects settings changes", () => {
 const initial={...snapshot(),masterVolume:1,stems:snapshot().stems.map(s=>({...s,volume:1,muted:false,solo:false})),loop:{start:null,end:null,enabled:false}};
 assert.equal(hasMixChanges(initial),false);assert.equal(hasMixChanges({...initial,masterVolume:.8}),true);
 const saved=snapshot();assert.equal(hasMixChanges(saved,saved),false);assert.equal(hasMixChanges({...saved,loop:{...saved.loop,start:3.000001}},saved),false);assert.equal(hasMixChanges({...saved,stems:saved.stems.map(s=>({...s,muted:false}))},saved),true);
});
