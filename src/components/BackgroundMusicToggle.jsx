import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { BackgroundMusic } from "../audio/BackgroundMusic";
import { backgroundSources } from "../audio/backgroundSources";
import { useThemePreference } from "../hooks/useChristmasSeason";

const KEY = "stemforge.background-music";
function readEnabled() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export default function BackgroundMusicToggle({ route }) {
  const theme = useThemePreference();
  const [player] = useState(() => new BackgroundMusic({ sources: backgroundSources, enabled: readEnabled() }));
  const { enabled, status } = useSyncExternalStore(player.subscribe, player.getSnapshot);
  useLayoutEffect(() => { player.configure({ theme, route }); }, [player, theme, route]);
  useLayoutEffect(() => { player.mount(); return () => player.unmount(); }, [player]);
  useEffect(() => {
    const unlock = event => {
      if (event.target.closest?.("[data-background-music-toggle]")) return;
      if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
      if (player.getSnapshot().status === "blocked") player.retry();
    };
    const storage = event => { if (event.key === KEY || event.key === null) player.setEnabled(readEnabled()); };
    document.addEventListener("pointerdown", unlock, { passive: true });
    document.addEventListener("keydown", unlock);
    window.addEventListener("storage", storage);
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
      window.removeEventListener("storage", storage);
    };
  }, [player]);
  function toggle() {
    if (status === "blocked" || status === "error") { player.retry(); return; }
    const next = !enabled;
    try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* Keep an in-memory preference. */ }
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
