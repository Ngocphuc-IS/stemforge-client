import assert from "node:assert/strict";
import { test } from "node:test";
import { MixerEngine } from "../src/audio/MixerEngine.js";

const sampleRate = 8_000;

class AudioBufferStub {
  constructor(channels, length, rate) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = rate;
    this.duration = length / rate;
    this.channels = Array.from({ length: channels }, () => new Float32Array(length));
  }

  getChannelData(channel) { return this.channels[channel]; }
  copyToChannel(data, channel) { this.channels[channel].set(data); }
}

class AudioContextStub {
  sampleRate = sampleRate;
  currentTime = 0;
  state = "running";
  scheduled = [];

  createGain() {
    const gain = { value: 0, setTargetAtTime(value) { this.value = value; } };
    return { gain, connect() {}, disconnect() {} };
  }

  createBuffer(channels, length, rate) { return new AudioBufferStub(channels, length, rate); }

  async decodeAudioData(seconds) {
    const buffer = this.createBuffer(2, seconds * sampleRate, sampleRate);
    buffer.getChannelData(0).fill(0.25);
    buffer.getChannelData(1).fill(0.5);
    return buffer;
  }

  createBufferSource() {
    const context = this;
    return {
      loop: false,
      connect(gainNode) { this.gain = gainNode.gain; },
      disconnect() {},
      stop() { this.stopped = true; },
      start(when, offset) { context.scheduled.push({ source: this, when, offset }); },
    };
  }

  close() { this.state = "closed"; }
}

function fixtures(...durations) {
  return durations.map((seconds, index) => ({
    id: String(index),
    name: `Stem ${index + 1}`,
    file: { arrayBuffer: async () => seconds },
  }));
}

async function mixer(t, ...durations) {
  const oldWindow = globalThis.window;
  globalThis.window = { AudioContext: AudioContextStub };
  const engine = new MixerEngine();
  t.after(() => {
    engine.destroy();
    globalThis.window = oldWindow;
  });
  await engine.load(fixtures(...durations));
  return engine;
}

function closeTo(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `Expected ${expected}, got ${actual}`);
}

test("validates A and B and clears the range when a different track loads", async (t) => {
  const engine = await mixer(t, 10);
  assert.equal(engine.setLoopEnd(4), false);
  assert.equal(engine.setLoopStart(10), false);
  assert.equal(engine.setLoopStart(3.00004), true);
  assert.equal(engine.setLoopEnd(3), false);
  assert.equal(engine.setLoopEnd(7), true);
  engine.setLoopEnabled(true);
  assert.deepEqual(engine.getSnapshot().loop, { start: 3, end: 7, enabled: true });
  assert.equal(engine.setLoopStart(8), true);
  assert.deepEqual(engine.getSnapshot().loop, { start: 8, end: null, enabled: false });
  await engine.load(fixtures(1));
  assert.deepEqual(engine.getSnapshot().loop, { start: null, end: null, enabled: false });
  assert.equal(engine.currentTime, 0);
});

test("native loop sources share a start time and keep running through multiple wraps", async (t) => {
  const engine = await mixer(t, 10, 10);
  engine.setLoopStart(2);
  engine.setLoopEnd(5);
  engine.setLoopEnabled(true);
  await engine.play();

  const scheduled = engine.ctx.scheduled;
  assert.equal(scheduled.length, 2);
  for (const { source, when, offset } of scheduled) {
    assert.equal(when, scheduled[0].when);
    assert.equal(offset, 2);
    assert.equal(source.loop, true);
    assert.equal(source.loopStart, 2);
    assert.equal(source.loopEnd, 5);
  }

  engine.ctx.currentTime = scheduled[0].when + 6.5;
  engine.tick();
  closeTo(engine.currentTime, 2.5);
  assert.equal(engine.playing, true);
  engine.toggleSolo("1");
  assert.equal(scheduled[0].source.gain.value, 0);
  assert.equal(scheduled[1].source.gain.value, 1);
  engine.toggleSolo("1");
  assert.equal(scheduled[0].source.gain.value, 1);
  assert.equal(scheduled.length, 2);
});

test("shorter stems go silent through B and rejoin on the shared loop", async (t) => {
  const engine = await mixer(t, 10, 4, 1);
  assert.deepEqual(engine.getSnapshot().warnings, []);
  engine.setLoopStart(2);
  engine.setLoopEnd(6);
  engine.setLoopEnabled(true);
  engine.seek(5);
  await engine.play();

  const [long, short] = engine.ctx.scheduled;
  assert.equal(engine.ctx.scheduled.length, 2);
  assert.equal(long.when, short.when);
  assert.equal(long.offset, 5);
  assert.equal(short.offset, 3);
  assert.equal(short.source.loopStart, 0);
  assert.equal(short.source.loopEnd, 4);
  const padded = short.source.buffer;
  assert.equal(padded.getChannelData(0)[0], 0.25);
  assert.equal(padded.getChannelData(1)[0], 0.5);
  assert.equal(padded.getChannelData(1)[2 * sampleRate], 0);
  engine.seek(3);
  assert.equal(engine.ctx.scheduled.at(-1).source.buffer, padded);
});

test("pause, stop, and seek outside the loop preserve normal transport", async (t) => {
  const engine = await mixer(t, 10);
  engine.setLoopStart(2);
  engine.setLoopEnd(6);
  engine.setLoopEnabled(true);
  await engine.play();
  engine.ctx.currentTime = engine.ctx.scheduled[0].when + 1;
  engine.pause();
  closeTo(engine.currentTime, 3);
  assert.equal(engine.ctx.scheduled[0].source.stopped, true);
  await engine.play();
  closeTo(engine.ctx.scheduled.at(-1).offset, 3);
  engine.stop();
  assert.equal(engine.currentTime, 2);

  engine.seek(8);
  assert.equal(engine.getSnapshot().loop.enabled, false);
  assert.equal(engine.currentTime, 8);
  await engine.play();
  assert.equal(engine.ctx.scheduled.at(-1).source.loop, false);
  engine.ctx.currentTime = engine.ctx.scheduled.at(-1).when + 3;
  engine.tick();
  assert.equal(engine.playing, false);
  assert.equal(engine.currentTime, 0);
});

test("disabling a playing loop keeps its wrapped position and cancels old sources", async (t) => {
  const engine = await mixer(t, 10);
  engine.setLoopStart(2);
  engine.setLoopEnd(4);
  engine.setLoopEnabled(true);
  await engine.play();
  const old = engine.ctx.scheduled[0];
  engine.ctx.currentTime = old.when + 2.25;
  engine.setLoopEnabled(false);
  assert.equal(old.source.stopped, true);
  const next = engine.ctx.scheduled.at(-1);
  closeTo(next.offset, 2.25);
  assert.equal(next.source.loop, false);
});

test("a delayed AudioContext resume cannot restart playback after Stop", async (t) => {
  const engine = await mixer(t, 10);
  engine.ctx.state = "suspended";
  let finishResume;
  engine.ctx.resume = () => new Promise((resolve) => { finishResume = resolve; });
  const playing = engine.play();
  engine.stop();
  finishResume();
  await playing;
  assert.equal(engine.playing, false);
  assert.equal(engine.ctx.scheduled.length, 0);
});

test("shared settings restore by stem ID and Play begins at A with the saved gains", async (t) => {
  const engine = await mixer(t, 10, 10);
  const settings = {
    masterVolume: 0.7,
    stems: new Map([
      ["1", { volume: 0.6, muted: false, solo: true }],
      ["0", { volume: 0.2, muted: true, solo: false }],
    ]),
    loop: { start: 2, end: 4, enabled: true },
  };
  await engine.load(fixtures(10, 10), settings);
  assert.equal(engine.getSnapshot().mixRestored, true);
  assert.equal(engine.playing, false);
  assert.equal(engine.currentTime, 2);
  assert.equal(engine.master.gain.value, 0.7);
  assert.deepEqual(engine.getSnapshot().stems.map(({ volume, muted, solo }) => ({ volume, muted, solo })),
    [settings.stems.get("0"), settings.stems.get("1")]);
  await engine.play();
  assert.deepEqual(engine.ctx.scheduled.map(({ source, offset }) => [source.gain.value, offset]), [[0, 2], [0.6, 2]]);
});

test("Mute silences an active Solo stem and unmuting restores only that stem", async (t) => {
  const engine = await mixer(t, 10, 10);
  const gains = () => engine.ctx.scheduled.map(({ source }) => source.gain.value);
  await engine.play();

  engine.setVolume("1", 0.6);
  engine.toggleSolo("1");
  assert.deepEqual(gains(), [0, 0.6]);
  engine.toggleMute("1");
  assert.deepEqual(gains(), [0, 0]);
  assert.equal(engine.getSnapshot().stems[1].solo, true);

  engine.toggleMute("1");
  assert.deepEqual(gains(), [0, 0.6]);
  assert.equal(engine.playing, true);
});

test("a shared mix stays silent when its only Solo stem is muted", async (t) => {
  const engine = await mixer(t, 10, 10);
  await engine.load(fixtures(10, 10), {
    masterVolume: 1,
    stems: new Map([
      ["0", { volume: 0.8, muted: false, solo: false }],
      ["1", { volume: 0.6, muted: true, solo: true }],
    ]),
    loop: null,
  });
  assert.equal(engine.getSnapshot().mixRestored, true);
  await engine.play();
  assert.deepEqual(engine.ctx.scheduled.map(({ source }) => source.gain.value), [0, 0]);
});

test("a shared link cannot apply settings to a changed stem list or an out-of-range loop", async (t) => {
  const engine = await mixer(t, 10);
  const settings = {
    masterVolume: 0.5,
    stems: new Map([["missing", { volume: 0.2, muted: true, solo: false }]]),
    loop: { start: 2, end: 12, enabled: true },
  };
  await engine.load(fixtures(10), settings);
  assert.equal(engine.getSnapshot().mixRestored, false);
  assert.equal(engine.getSnapshot().masterVolume, 1);
  assert.match(engine.getSnapshot().warnings[0], /stems have changed/);

  settings.stems = new Map([["0", { volume: 0.2, muted: true, solo: false }]]);
  await engine.load(fixtures(10), settings);
  assert.equal(engine.getSnapshot().mixRestored, true);
  assert.equal(engine.getSnapshot().loop.enabled, false);
  assert.match(engine.getSnapshot().warnings[0], /outside the audio/);
});
