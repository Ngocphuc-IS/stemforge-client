import { activePlayer } from "../lib/activePlayer";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { BackgroundMusic } from "../audio/BackgroundMusic";
import { backgroundSources } from "../audio/backgroundSources";
import { useThemePreference } from "../hooks/useChristmasSeason";

export default function BackgroundMusicToggle({ route }) {
  const theme = useThemePreference();
  const active = useSyncExternalStore(activePlayer.subscribe, activePlayer.getSnapshot);
  const audioRoute = active ? "detail" : route;
  const [player] = useState(() => new BackgroundMusic({ sources: backgroundSources }));
  const { enabled, status } = useSyncExternalStore(player.subscribe, player.getSnapshot);
  useLayoutEffect(() => { player.configure({ theme, route: audioRoute }); }, [player, theme, audioRoute]);
  useLayoutEffect(() => { player.mount(); return () => player.unmount(); }, [player]);
  useEffect(() => {
    const unlock = event => {
      if (event.target.closest?.("[data-background-music-toggle]")) return;
      if (event.type === "keydown" && (event.repeat || ["Escape", "Shift", "Control", "Alt", "Meta"].includes(event.key))) return;
      if (player.getSnapshot().status === "blocked") player.retry();
    };
    // A touch may grant activation on release rather than pointerdown.
    const gestures = ["pointerdown", "pointerup", "click", "touchend", "keydown"];
    gestures.forEach(type => document.addEventListener(type, unlock, { passive: true }));
    return () => gestures.forEach(type => document.removeEventListener(type, unlock));
  }, [player]);
  function toggle() {
    if (status === "blocked" || status === "error") { player.retry(); return; }
    const next = !enabled;
    player.setEnabled(next);
  }
  const waiting = status === "blocked" || status === "error";
  const title = status === "blocked" ? "Play background music" : status === "error" ? "Retry background music" :
    !enabled ? "Turn on background music" : status === "mixer" ? "Background music on, paused in mixer" :
      status === "preview" ? "Background music on, paused for Track preview" : "Turn off background music";
  return <button type="button" data-background-music-toggle data-status={status} onClick={toggle}
    aria-label={title} title={title} aria-pressed={enabled && !waiting}
    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-current/30 text-current transition-colors hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18V5l11-2v13M9 8l11-2" />
      <ellipse cx="6" cy="18" rx="3" ry="2.5" /><ellipse cx="17" cy="16" rx="3" ry="2.5" />
      {(!enabled || waiting) && <path d="m3 3 18 18" />}
    </svg>
  </button>;
}
