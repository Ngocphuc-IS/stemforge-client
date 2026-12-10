import { previewAudioFocus } from "./AudioFocus.js";

export class BackgroundMusic {
  constructor({ sources, makeAudio = () => new Audio(), focus = previewAudioFocus, enabled = true }) {
    this.sources = sources;
    this.makeAudio = makeAudio;
    this.focus = focus;
    this.media = null;
    this.active = false;
    this.enabled = enabled;
    this.theme = null;
    this.route = null;
    this.serial = 0;
    this.pending = null;
    this.listeners = new Set();
    this.snapshot = { enabled, status: enabled ? "idle" : "off" };
  }
  subscribe = listener => { this.listeners.add(listener); return () => this.listeners.delete(listener); };
  getSnapshot = () => this.snapshot;
  publish(status) {
    if (this.snapshot.status === status && this.snapshot.enabled === this.enabled) return;
    this.snapshot = { enabled: this.enabled, status };
    this.listeners.forEach(listener => listener());
  }
  mixer() { return this.route === "detail" || this.route === "mixer"; }
  wanted() { return this.active && this.enabled && !this.mixer() && !this.focus.busy() && Boolean(this.sources[this.theme]); }
  mount() {
    if (this.active) return;
    this.active = true;
    this.unsubscribe = this.focus.subscribe(() => {
      if (this.focus.busy()) this.sync();
      // React cleans up the old reel before configuring the destination route.
      // Resume only after that synchronous handoff can suppress audio in mixer.
      else queueMicrotask(() => this.sync());
    });
    this.sync();
  }
  configure({ theme, route }) {
    const changed = theme !== this.theme;
    const enteringMixer = !this.mixer() && (route === "detail" || route === "mixer");
    this.theme = theme;
    this.route = route;
    if (changed) this.releaseMedia();
    if (enteringMixer) { this.pause(); this.rewind(); }
    this.sync();
  }
  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.sync();
  }
  retry() {
    if (!this.wanted()) return;
    this.sync();
  }
  pause() {
    this.serial++;
    this.pending = null;
    this.media?.pause();
  }
  rewind() {
    if (!this.media) return;
    try { this.media.currentTime = 0; } catch { /* New media already starts at zero. */ }
  }
  releaseMedia() {
    this.pause();
    if (!this.media) return;
    this.media.removeEventListener("error", this.onError);
    this.media.removeEventListener("playing", this.onPlaying);
    this.media.removeAttribute("src");
    this.media.load();
    this.media = null;
  }
  sync() {
    if (!this.active) return;
    if (!this.wanted()) {
      this.pause();
      this.publish(!this.enabled ? "off" : this.mixer() ? "mixer" : this.focus.busy() ? "preview" : "idle");
      return;
    }
    if (!this.media) {
      try {
        const media = this.makeAudio(), source = this.sources[this.theme];
        this.media = media;
        media.loop = true;
        media.autoplay = true;
        media.preload = "none";
        media.volume = source.volume;
        media.src = source.url;
        this.onError = () => { if (this.media === media) { this.pause(); this.publish("error"); } };
        this.onPlaying = () => {
          if (this.media !== media || !this.wanted()) media.pause();
          else this.publish("playing");
        };
        media.addEventListener("error", this.onError);
        media.addEventListener("playing", this.onPlaying);
      } catch {
        this.releaseMedia();
        this.publish("error");
        return;
      }
    }
    const media = this.media;
    if (this.pending?.media === media) return;
    if (!media.paused && this.snapshot.status === "playing") return;
    const serial = ++this.serial;
    this.pending = { media, serial };
    this.publish("loading");
    // Invoke play synchronously, so an explicit click retains its user activation.
    let playing;
    try { playing = media.play(); } catch (error) { playing = Promise.reject(error); }
    Promise.resolve(playing).then(() => {
      if (this.media !== media || !this.wanted()) { media.pause(); return; }
      if (serial !== this.serial) return;
      this.pending = null;
      this.publish("playing");
    }, error => {
      if (this.media !== media || serial !== this.serial || !this.active) return;
      this.pending = null;
      if (!this.wanted()) { media.pause(); return; }
      this.publish(error.name === "NotAllowedError" ? "blocked" : "error");
    });
  }
  unmount() {
    this.active = false;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.releaseMedia();
    this.publish(this.enabled ? "idle" : "off");
  }
}
