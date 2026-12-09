import { decodeSharedMix, encodeSharedMix } from "./sharedMix.js";

const idPattern = /^[0-9a-f]{24}$/;

// One tab-local, in-memory entry. Never persist private metadata or access tokens.
export function createListeningSession() {
  let scope = 0;
  let snapshot = null;
  const listeners = new Set();
  const publish = value => {
    snapshot = value;
    listeners.forEach(callback => callback());
  };
  return {
    subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
    getSnapshot() { return snapshot; },
    setScope(next) {
      if (scope === next) return;
      scope = next;
      publish(null);
    },
    save(ownerScope, track, engine) {
      if (scope !== ownerScope || !idPattern.test(track?._id) || typeof track.title !== "string") return;
      const state = engine.getSnapshot();
      if (state.status !== "ready" || !state.duration || !state.stems.length || state.stems.some(stem => stem.error)) return;
      const mixToken = encodeSharedMix(state);
      if (!mixToken || !decodeSharedMix(mixToken)) return;
      const position = engine.currentTime;
      if (!Number.isFinite(position) || position < 0) return;
      publish({ scope, trackId: track._id, title: track.title, mixToken, position });
    },
    read(ownerScope, trackId) {
      return scope === ownerScope && snapshot?.trackId === trackId ? snapshot : null;
    },
    forget(ownerScope, trackId) {
      if (scope === ownerScope && snapshot?.trackId === trackId) publish(null);
    },
  };
}
export const listeningSession = createListeningSession();
