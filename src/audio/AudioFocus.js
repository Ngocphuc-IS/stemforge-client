// Synchronous, scoped leases stop ambience before preview playback is requested.
export function createAudioFocus() {
  const leases = new Set(), listeners = new Set();
  const notify = () => listeners.forEach(listener => listener());
  return {
    busy: () => leases.size > 0,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    acquire() {
      const lease = Symbol("preview");
      leases.add(lease); notify();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        leases.delete(lease); notify();
      };
    },
  };
}
export const previewAudioFocus = createAudioFocus();
