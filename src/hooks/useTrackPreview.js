import { useEffect, useState, useSyncExternalStore } from "react";
import { TrackPreview } from "../audio/TrackPreview";

export function useTrackPreview(track, visible) {
  const [preview] = useState(() => new TrackPreview());
  const [muted, setMuted] = useState(false);
  const snapshot = useSyncExternalStore(preview.subscribe, preview.getSnapshot);

  useEffect(() => {
    if (!visible || muted || !track) return;
    // Avoid starting downloads for records crossed during a fast scroll.
    const timer = setTimeout(() => preview.select(track), 180);
    const retry = event => {
      if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
      if (preview.getSnapshot().status === "blocked") preview.select(track);
    };
    document.addEventListener("pointerdown", retry, { passive: true });
    document.addEventListener("keydown", retry);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", retry);
      document.removeEventListener("keydown", retry);
      preview.stop();
    };
  }, [preview, track, visible, muted]);

  useEffect(() => () => preview.stop(), [preview]);
  return { ...snapshot, muted, toggleMuted: () => setMuted(value => !value) };
}
