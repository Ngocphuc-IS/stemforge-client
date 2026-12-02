// Multi-stem mixer on the Web Audio API.
// All stems are started with ONE shared ctx time, so they stay sample-aligned.
// Contract rules: stemId = channel key, keep array order, all stems start at 0,
// timeline = longest stem, shorter stem simply goes silent, max 4 stems.

const MAX_STEMS = 4;
const PEAK_BUCKETS = 800;
const MISMATCH_TOLERANCE_S = 0.05;
const EMPTY_LOOP = Object.freeze({ start: null, end: null, enabled: false });

function computePeaks(buffer, buckets = PEAK_BUCKETS) {
  const data = buffer.getChannelData(0);
  const size = Math.max(1, Math.floor(data.length / buckets));
  const peaks = new Float32Array(buckets);
  for (let b = 0; b < buckets; b++) {
    let max = 0;
    const start = b * size;
    const end = Math.min(start + size, data.length);
    for (let i = start; i < end; i++) {
      const v = Math.abs(data[i]);
      if (v > max) max = v;
    }
    peaks[b] = max;
  }
  return peaks;
}

export class MixerEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.masterVolume = 1;
    this.stems = []; // internal stem objects
    this.sources = [];
    this.playing = false;
    this.baseOffset = 0; // seconds into the timeline when the current run started
    this.startCtxTime = 0; // ctx time when the current run started
    this.loop = EMPTY_LOOP;
    this.mixRestored = false;
    this.loopBuffers = new Map();
    this.playRequest = 0;
    this.status = "idle"; // idle | loading | ready
    this.loadId = 0; // bumped by every load()/destroy(): lets us ignore stale results
    this.loadAbort = null;
    this.warnings = [];
    this.listeners = new Set();
    this.snapshot = this.#buildSnapshot();
  }

  // ---- external-store API (for useSyncExternalStore) ----
  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getSnapshot = () => this.snapshot;

  #emit() {
    this.snapshot = this.#buildSnapshot();
    this.listeners.forEach((fn) => fn());
  }

  #buildSnapshot() {
    return {
      status: this.status,
      playing: this.playing,
      duration: this.duration,
      loop: this.loop,
      mixRestored: this.mixRestored,
      masterVolume: this.masterVolume,
      warnings: this.warnings,
      sampleRate: this.ctx?.sampleRate ?? null,
      stems: this.stems.map((s) => ({
        id: s.id,
        name: s.name,
        duration: s.duration,
        volume: s.volume,
        muted: s.muted,
        solo: s.solo,
        error: s.error,
        peaks: s.peaks,
      })),
    };
  }

  get duration() {
    return this.stems.reduce((m, s) => (s.buffer ? Math.max(m, s.duration) : m), 0);
  }

  get currentTime() {
    if (!this.playing || !this.ctx) return this.baseOffset;
    const t = this.baseOffset + Math.max(0, this.ctx.currentTime - this.startCtxTime);
    const { enabled, start, end } = this.loop;
    if (enabled && t >= end) return start + (t - end) % (end - start);
    return Math.min(t, this.duration);
  }

  // Call from the animation loop: stops at the end of the longest stem.
  tick() {
    if (this.playing && !this.loop.enabled && this.currentTime >= this.duration) {
      this.#stopSources();
      this.playing = false;
      this.baseOffset = 0;
      this.#emit();
    }
  }

  #ensureCtx() {
    if (!this.ctx || this.ctx.state === "closed") {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.masterVolume;
      this.master.connect(this.ctx.destination);
      // gain nodes belong to the old context: rebuild them
      for (const s of this.stems) this.#attachGain(s);
    }
    return this.ctx;
  }

  #attachGain(stem) {
    stem.gainNode = this.ctx.createGain();
    stem.gainNode.connect(this.master);
    stem.gainNode.gain.value = this.#effectiveGain(stem);
  }

  #effectiveGain(stem) {
    const anySolo = this.stems.some((s) => s.solo);
    if (anySolo) return stem.solo ? stem.volume : 0;
    return stem.muted ? 0 : stem.volume;
  }

  #applyGains() {
    if (!this.ctx) return;
    for (const s of this.stems) {
      s.gainNode?.gain.setTargetAtTime(this.#effectiveGain(s), this.ctx.currentTime, 0.01);
    }
  }

  // Invalidate any load in flight: its downloads are aborted and its result is ignored.
  #cancelLoad() {
    this.loadId += 1;
    this.playRequest += 1;
    this.loadAbort?.abort();
    this.loadAbort = null;
  }

  // sources: [{ id, name, url?, file? }]  (max 4, order is kept)
  // Only the LATEST call may update the engine/UI. It never rejects.
  // Resolves true if this call's result was applied, false if it was superseded or cancelled.
  async load(sources, mix = null) {
    this.#cancelLoad();
    const loadId = this.loadId;
    const abort = new AbortController();
    this.loadAbort = abort;
    const isStale = () => loadId !== this.loadId;

    this.#stopSources();
    this.playing = false;
    this.baseOffset = 0;
    this.loop = EMPTY_LOOP;
    this.mixRestored = false;
    this.loopBuffers.clear();
    this.stems.forEach((s) => s.gainNode?.disconnect());
    this.stems = [];
    this.warnings = [];
    this.status = "loading";
    this.#emit();

    try {
      const ctx = this.#ensureCtx();
      const list = sources.slice(0, MAX_STEMS);
      const warnings = []; // local: a superseded load must never touch this.warnings
      if (sources.length > MAX_STEMS) {
        warnings.push(`Only the first ${MAX_STEMS} stems are loaded (contract limit).`);
      }

      const stems = await Promise.all(
        list.map(async (src) => {
          const stem = {
            id: src.id, name: src.name, buffer: null, duration: 0, peaks: null,
            volume: 1, muted: false, solo: false, error: null, gainNode: null,
          };
          try {
            let ab;
            if (src.file) {
              ab = await src.file.arrayBuffer();
            } else {
              const res = await fetch(src.url, { signal: abort.signal });
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              ab = await res.arrayBuffer();
            }
            stem.buffer = await ctx.decodeAudioData(ab);
            stem.duration = stem.buffer.duration;
            stem.peaks = computePeaks(stem.buffer);
          } catch (err) {
            if (isStale() || err.name === "AbortError") return stem; // cancelled: result is dropped below
            stem.error =
              err instanceof TypeError
                ? "Network/CORS error: the file could not be fetched."
                : err.name === "EncodingError" || /decode/i.test(err.message)
                  ? "This browser cannot decode this file (format unsupported?)."
                  : err.message;
          }
          return stem;
        }),
      );

      // A newer load() or destroy() happened while we were downloading: drop everything.
      if (isStale()) return false;

      this.stems = stems;
      if (mix) this.#restoreMix(mix, warnings);
      for (const s of this.stems) this.#attachGain(s);

      // Alignment checks
      const ok = stems.filter((s) => s.buffer);
      const longest = ok.reduce((m, s) => Math.max(m, s.duration), 0);
      for (const s of ok) {
        if (longest - s.duration > MISMATCH_TOLERANCE_S) {
          warnings.push(
            `"${s.name}" is ${s.duration.toFixed(2)}s but the longest stem is ${longest.toFixed(2)}s: it goes silent after ${s.duration.toFixed(2)}s.`,
          );
        }
      }
      for (const s of stems.filter((x) => x.error)) {
        warnings.push(`"${s.name}": ${s.error}`);
      }

      this.warnings = warnings;
      this.status = "ready";
      this.#emit();
      return true;
    } catch (err) {
      if (isStale()) return false;
      this.warnings = [`Could not load stems: ${err.message}`];
      this.status = "ready";
      this.#emit();
      return false;
    }
  }

  #stopSources() {
    for (const src of this.sources) {
      try { src.stop(); } catch { /* already stopped */ }
      src.disconnect();
    }
    this.sources = [];
  }

  // A stem that ends mid-loop plays silence until B, then comes back in at A.
  #getLoopBuffer(stem, region) {
    let padded = this.loopBuffers.get(stem);
    if (padded) return padded;
    const { sampleRate, numberOfChannels } = stem.buffer;
    const startFrame = Math.round(region.start * sampleRate);
    const endFrame = Math.round(region.end * sampleRate);
    padded = this.ctx.createBuffer(numberOfChannels, endFrame - startFrame, sampleRate);
    for (let channel = 0; channel < numberOfChannels; channel += 1) {
      padded.copyToChannel(stem.buffer.getChannelData(channel).subarray(startFrame), channel);
    }
    this.loopBuffers.set(stem, padded);
    return padded;
  }

  // Start every stem at the SAME ctx time from `offset` seconds.
  #startAt(offset) {
    const ctx = this.ctx;
    const region = this.loop.enabled ? this.loop : null;
    const channels = [];
    for (const s of this.stems) {
      if (!s.buffer || (region ? region.start : offset) >= s.duration) continue;
      const src = ctx.createBufferSource();
      const endsDuringLoop = region && s.duration < region.end;
      src.buffer = endsDuringLoop ? this.#getLoopBuffer(s, region) : s.buffer;
      if (region) {
        src.loop = true;
        src.loopStart = endsDuringLoop ? 0 : region.start;
        src.loopEnd = endsDuringLoop ? src.buffer.duration : region.end;
      }
      channels.push({ src, gain: s.gainNode, offset: endsDuringLoop ? offset - region.start : offset });
    }

    this.#stopSources();
    const t0 = ctx.currentTime + 0.05; // schedule after preparing every source
    for (const { src, gain, offset: channelOffset } of channels) {
      src.connect(gain);
      src.start(t0, channelOffset);
      this.sources.push(src);
    }
    this.baseOffset = offset;
    this.startCtxTime = t0;
    this.playing = true;
  }

  async play() {
    if (this.status !== "ready" || this.duration === 0) return;
    const request = ++this.playRequest;
    const ctx = this.#ensureCtx();
    if (ctx.state === "suspended") await ctx.resume(); // must follow a user gesture
    if (request !== this.playRequest) return;
    const offset = this.baseOffset >= this.duration ? 0 : this.baseOffset;
    this.#startAt(this.loop.enabled && !this.#insideLoop(offset) ? this.loop.start : offset);
    this.#emit();
  }

  pause() {
    this.playRequest += 1;
    if (!this.playing) return;
    const t = this.currentTime;
    this.#stopSources();
    this.playing = false;
    this.baseOffset = t;
    this.#emit();
  }

  stop() {
    this.playRequest += 1;
    this.#stopSources();
    this.playing = false;
    this.baseOffset = this.loop.enabled ? this.loop.start : 0;
    this.#emit();
  }

  seek(seconds) {
    const t = Math.min(Math.max(0, seconds), this.duration);
    if (this.loop.enabled && !this.#insideLoop(t)) {
      this.loop = { ...this.loop, enabled: false };
    }
    if (this.playing) this.#startAt(t);
    else this.baseOffset = t;
    this.#emit();
  }

  #insideLoop(position) {
    return position >= this.loop.start && position < this.loop.end;
  }

  #restoreMix(mix, warnings) {
    if (mix.stems.size !== this.stems.length || this.stems.some((stem) => !mix.stems.has(stem.id))) {
      warnings.push("This track’s stems have changed. The shared mix could not be applied.");
      return;
    }

    for (const stem of this.stems) Object.assign(stem, mix.stems.get(stem.id));
    this.masterVolume = mix.masterVolume;
    this.master.gain.value = mix.masterVolume;
    this.mixRestored = true;
    if (!mix.loop) return;

    const { start, end, enabled } = mix.loop;
    const snappedStart = this.#markerTime(start);
    const snappedEnd = end === null ? null : this.#markerTime(end);
    // Allow a sample of rounding when a different device decodes the same stems.
    if (snappedStart === null || snappedStart >= this.duration ||
      (end !== null && (end > this.duration + 1 / this.ctx.sampleRate || snappedEnd <= snappedStart))) {
      warnings.push("The shared loop falls outside the audio available on this device.");
      return;
    }
    this.loop = { start: snappedStart, end: snappedEnd, enabled };
    if (enabled) this.baseOffset = snappedStart;
  }

  #markerTime(seconds) {
    if (this.duration === 0 || !Number.isFinite(seconds)) return null;
    const rate = this.ctx.sampleRate;
    const clamped = Math.min(Math.max(0, seconds), this.duration);
    return Math.round(clamped * rate) / rate;
  }

  #updateLoop(next) {
    const previous = this.loop;
    const position = this.currentTime;
    if (previous.start !== next.start || previous.end !== next.end) this.loopBuffers.clear();
    this.loop = next;
    if (previous.enabled !== next.enabled) {
      const offset = next.enabled && !this.#insideLoop(position) ? next.start : position;
      if (this.playing) this.#startAt(offset);
      else this.baseOffset = offset;
    }
    this.#emit();
  }

  setLoopStart(seconds) {
    const start = this.#markerTime(seconds);
    if (start === null || start >= this.duration) return false;
    const lastEnd = this.loop.end;
    const end = lastEnd !== null && lastEnd > start ? lastEnd : null;
    this.#updateLoop({ start, end, enabled: false });
    return true;
  }

  setLoopEnd(seconds) {
    const end = this.#markerTime(seconds);
    if (this.loop.start === null || end === null || end <= this.loop.start) return false;
    this.#updateLoop({ ...this.loop, end, enabled: false });
    return true;
  }

  setLoopEnabled(enabled) {
    if (enabled === this.loop.enabled || (enabled && this.loop.end === null)) return;
    this.#updateLoop({ ...this.loop, enabled });
  }

  clearLoop() {
    this.#updateLoop(EMPTY_LOOP);
  }

  setVolume(id, v) {
    const s = this.stems.find((x) => x.id === id);
    if (!s) return;
    s.volume = v;
    this.#applyGains();
    this.#emit();
  }

  toggleMute(id) {
    const s = this.stems.find((x) => x.id === id);
    if (!s) return;
    s.muted = !s.muted;
    this.#applyGains();
    this.#emit();
  }

  toggleSolo(id) {
    const s = this.stems.find((x) => x.id === id);
    if (!s) return;
    s.solo = !s.solo;
    this.#applyGains();
    this.#emit();
  }

  setMasterVolume(v) {
    this.masterVolume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.01);
    this.#emit();
  }

  destroy() {
    this.#cancelLoad(); // abort downloads, ignore any result that arrives later
    this.#stopSources();
    this.playing = false;
    this.loopBuffers.clear();
    if (this.ctx && this.ctx.state !== "closed") this.ctx.close();
    this.ctx = null;
    this.master = null;
  }
}
