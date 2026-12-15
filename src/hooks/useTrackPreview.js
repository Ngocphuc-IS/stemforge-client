import { activePlayer } from "../lib/activePlayer";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { TrackPreview } from "../audio/TrackPreview";

export function useTrackPreview(track, visible) {
  const [preview] = useState(() => new TrackPreview());
  const snapshot = useSyncExternalStore(preview.subscribe, preview.getSnapshot);

  const active = useSyncExternalStore(activePlayer.subscribe, activePlayer.getSnapshot);
  const selected = visible && Boolean(track) && !active;
  // This reservation depends on being in the reel, not on the current Track ID.
  // A Track switch must never briefly hand audio back to background music.
  useLayoutEffect(() => {
    if (selected) return preview.reserveSelection();
  }, [preview, selected]);

  useLayoutEffect(() => {
    if (!selected) return;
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
  }, [preview, track, selected]);

  useLayoutEffect(() => () => preview.stop(), [preview]);
  return snapshot;
}
