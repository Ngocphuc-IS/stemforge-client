// A single route-retained mixer owns audio. The existing engine still owns all sound/loop state.
export function createActivePlayer() {
  let value = null, unsubscribe = null;
  const listeners = new Set(), notify = () => listeners.forEach(fn => fn());
  const api = {
    getSnapshot: () => value,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    attach(engine, track, scope, href) {
      unsubscribe?.();
      const update = () => { value = { engine, track, scope, href, state: engine.getSnapshot() }; notify(); };
      unsubscribe = engine.subscribe(update); update();
      return () => { if (value?.engine !== engine) return; unsubscribe?.(); unsubscribe = null; value = null; notify(); };
    },
    clear() { unsubscribe?.(); unsubscribe = null; value = null; notify(); },
  };
  return api;
}
export const activePlayer = createActivePlayer();

export function canRetainMixer(player, route, scope) {
  return player?.scope === scope && player.track._id === route.trackId && player.state.status === 'ready';
}
