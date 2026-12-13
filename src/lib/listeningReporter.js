// Best-effort analytics only. It never owns playback, Auth or mixer state.
export function isAudible(engine) {
  const state = engine.getSnapshot();
  const solo = state.stems.some(stem => stem.solo);
  return state.playing && engine.ctx?.state === "running" && state.masterVolume > 0 &&
    engine.currentTime < state.duration && state.stems.some(stem => !stem.error && !stem.muted && stem.volume > 0 && (!solo || stem.solo));
}
export class ListeningReporter {
  constructor({ engine, send, requestId, now = () => Date.now() }) {
    Object.assign(this, { engine, send, requestId, now });
    this.active = true; this.total = 0; this.seq = 0; this.pending = null;
    this.busy = false; this.next = 0; this.sessionId = null;
    this.last = engine.ctx?.currentTime ?? 0; this.context = engine.ctx; this.audible = isAudible(engine);
  }
  sample() {
    const clock = this.engine.ctx?.currentTime ?? 0;
    if (this.context === this.engine.ctx && this.audible) this.total += Math.max(0, clock - this.last) * 1000;
    this.context = this.engine.ctx; this.last = clock; this.audible = isAudible(this.engine);
  }
  async tick() {
    if (!this.active) return;
    this.sample();
    if (this.busy || this.now() < this.next || this.total < 1000) return;
    this.busy = true;
    try {
      const body = this.sessionId ? (this.pending ??= { seq: this.seq + 1, playedMs: Math.floor(this.total) }) : { requestId: this.requestId };
      const response = await this.send(this.sessionId, body);
      if (!this.active) return;
      const data = response.data;
      if (!data || data.eligible === false) { this.active = false; return; }
      if (!this.sessionId) this.sessionId = data.sessionId;
      this.seq = data.seq; this.pending = null; this.next = this.now() + 5000;
      if (data.qualified) this.active = false;
    } catch (error) {
      if (!this.active) return;
      if ([400,401,403,404,410].includes(error.status) || error.name === "AbortError") this.active = false;
      this.next = this.now() + (error.status === 429 ? Math.max(1, error.retryAfter ?? 60) : 5) * 1000;
      // A lost response retains the exact UUID or sequence/body; never invent a new intent.
    } finally { this.busy = false; }
  }
  stop() { this.active = false; }
}
