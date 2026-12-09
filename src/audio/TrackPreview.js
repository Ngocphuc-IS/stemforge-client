export const PREVIEW_SECONDS = 15;

// Streaming previews are separate from the sample-aligned full mixer.
// Only the selected public Track owns media elements; stop releases their downloads.
export class TrackPreview {
  constructor(makeAudio = () => new Audio()) {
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
    const run = { track, media: [], cleanups: [], abort: new AbortController() };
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
      media.currentTime = 0;
      const failed = () => this.#finish(run, "error");
      media.addEventListener("error", failed);
      run.cleanups.push(() => media.removeEventListener("error", failed));
    });
    run.start = setTimeout(() => this.#finish(run, "error"), 12_000);
    // Start the cap before any stem plays, not after the slowest play acknowledgement.
    run.end = setTimeout(() => this.#finish(run, "finished"), PREVIEW_SECONDS * 1000);
    await Promise.all(run.media.map(async media => {
      await media.play();
      // A late play resolution cannot resurrect a superseded Track.
      if (this.run !== run) media.pause();
    }));
    if (this.run !== run) return;
    clearTimeout(run.start);
    this.#publish("playing", run.track._id);
    const leaderIndex = run.track.stems.reduce((best, stem, index, stems) =>
      Number(stem.duration) > Number(stems[best].duration) ? index : best, 0);
    run.watch = setInterval(() => {
      const leader = run.media[leaderIndex];
      if (run.media.some(media => media.currentTime >= PREVIEW_SECONDS) || run.media.every(media => media.ended)) {
        this.#finish(run, "finished");
        return;
      }
      // Streaming is approximate; correct noticeable drift between original stems.
      run.media.forEach(media => {
        if (!media.ended && !media.seeking && Math.abs(media.currentTime - leader.currentTime) > 0.15) {
          media.currentTime = leader.currentTime;
        }
      });
    }, 200);
  }
}
