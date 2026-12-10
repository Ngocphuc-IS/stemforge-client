import { previewAudioFocus } from "./AudioFocus.js";

export const PREVIEW_SECONDS = 20;

// Streaming previews are separate from the sample-aligned full mixer.
// Only the selected public Track owns media elements; stop releases their downloads.
export class TrackPreview {
  constructor(makeAudio = () => new Audio(), focus = previewAudioFocus) {
    this.focus = focus;
    this.makeAudio = makeAudio;
    this.run = null;
    this.listeners = new Set();
    this.snapshot = { status: "idle", trackId: null };
  }
  subscribe = (callback) => {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  };
  getSnapshot = () => this.snapshot;
  #publish(status, trackId) {
    this.snapshot = { status, trackId };
    this.listeners.forEach(callback => callback());
  }
  #release(run) {
    run.abort.abort();
    clearTimeout(run.end);
    clearTimeout(run.start);
    clearInterval(run.watch);
    run.cleanups.forEach(cleanup => cleanup());
    run.media.forEach(media => {
      try {
        media.pause();
        media.removeAttribute("src");
        media.load();
      } catch { /* Continue releasing the other streams if one media element failed. */ }
    });
    run.releaseFocus?.();
  }
  // The selected reel owns audio through debounce/loading and Track handovers.
  reserveSelection() {
    const release = this.focus.acquire();
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.stop();
      release();
    };
  }
  stop() {
    const previous = this.run;
    this.run = null;
    if (previous) this.#release(previous);
    if (this.snapshot.status !== "idle") this.#publish("idle", null);
  }
  select(track) {
    this.stop();
    if (!track) return;
    const stems = track.stems;
    if (!track.isPublic || !Array.isArray(stems) || stems.length < 1 || stems.length > 4 ||
        stems.some(stem => {
          try { return new URL(stem.audioUrl).protocol !== "https:"; } catch { return true; }
        })) {
      this.#publish("error", track._id);
      return;
    }
    const run = { track, media: [], cleanups: [], cycle: 0, abort: new AbortController() };
    this.run = run;
    this.#publish("loading", track._id);
    this.#start(run).catch(error => {
      if (this.run !== run) return;
      this.#finish(run, error.name === "NotAllowedError" ? "blocked" : "error");
    });
  }
  #finish(run, status) {
    if (this.run !== run) return;
    this.run = null;
    this.#release(run);
    this.#publish(status, run.track._id);
  }
  #ready(media, signal, url) {
    return new Promise((resolve, reject) => {
      const clean = () => {
        clearTimeout(timeout);
        media.removeEventListener("canplay", ready);
        media.removeEventListener("error", failed);
        signal.removeEventListener("abort", aborted);
      };
      const ready = () => { clean(); resolve(); };
      const failed = () => { clean(); reject(new Error("Preview audio unavailable")); };
      const aborted = () => { clean(); reject(new DOMException("Preview superseded", "AbortError")); };
      const timeout = setTimeout(failed, 12_000);
      media.addEventListener("canplay", ready, { once: true });
      media.addEventListener("error", failed, { once: true });
      signal.addEventListener("abort", aborted, { once: true });
      try {
        media.src = url;
        media.load();
      } catch { failed(); }
    });
  }
  async #start(run) {
    await Promise.all(run.track.stems.map(async stem => {
      const media = this.makeAudio();
      run.media.push(media);
      media.crossOrigin = "anonymous";
      media.preload = "auto";
      media.volume = 0.55;
      return this.#ready(media, run.abort.signal, stem.audioUrl);
    }));
    if (this.run !== run) return;
    run.media.forEach(media => {
      const failed = () => this.#finish(run, "error");
      media.addEventListener("error", failed);
      run.cleanups.push(() => media.removeEventListener("error", failed));
    });
    const durations = run.media.map((media, index) =>
      Number.isFinite(media.duration) && media.duration > 0 ? media.duration : Number(run.track.stems[index].duration));
    run.leaderIndex = durations.reduce((best, duration, index) => duration > durations[best] ? index : best, 0);
    const longest = Math.max(...durations.filter(value => Number.isFinite(value) && value > 0));
    run.seconds = Math.min(PREVIEW_SECONDS, longest > 0 ? longest : PREVIEW_SECONDS);
    run.releaseFocus = this.focus.acquire();
    await this.#playCycle(run);
  }
  async #playCycle(run) {
    if (this.run !== run) return;
    clearTimeout(run.end);
    clearTimeout(run.start);
    clearInterval(run.watch);
    const cycle = ++run.cycle;
    const current = () => this.run === run && run.cycle === cycle;
    run.starting = true;
    const repeat = () => {
      if (!current()) return;
      // Never overlap cycles if a stream has not acknowledged playback.
      if (run.starting) { this.#finish(run, "error"); return; }
      void this.#playCycle(run);
    };
    try {
      run.media.forEach(media => { media.pause(); media.currentTime = 0; });
      run.start = setTimeout(() => { if (current()) this.#finish(run, "error"); }, 12_000);
      // Bound each cycle from its first play request, not its last acknowledgement.
      run.end = setTimeout(repeat, run.seconds * 1000);
      await Promise.all(run.media.map(async media => {
        await media.play();
        if (!current()) media.pause();
      }));
      if (!current()) return;
      clearTimeout(run.start);
      run.starting = false;
      this.#publish("playing", run.track._id);
      run.watch = setInterval(() => {
        if (!current()) return;
        const leader = run.media[run.leaderIndex];
        if (run.media.some(media => media.currentTime >= run.seconds) || run.media.every(media => media.ended)) {
          repeat();
          return;
        }
        // Streaming is approximate; correct noticeable drift between original stems.
        run.media.forEach(media => {
          if (!media.ended && !media.seeking && Math.abs(media.currentTime - leader.currentTime) > 0.15) {
            media.currentTime = leader.currentTime;
          }
        });
      }, 200);
    } catch (error) {
      if (current()) this.#finish(run, error.name === "NotAllowedError" ? "blocked" : "error");
    }
  }
}
