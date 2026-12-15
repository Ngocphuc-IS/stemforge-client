import { activePlayer } from "../lib/activePlayer";
import { useSyncExternalStore } from "react";
import { useAuth } from "../auth/useAuth";
import { listeningSession } from "../lib/listeningSession";
import { formatTime } from "../lib/visual";

export default function ContinueListening({ compact = false }) {
  const { epoch } = useAuth();
  const saved = useSyncExternalStore(listeningSession.subscribe, listeningSession.getSnapshot);
  const active = useSyncExternalStore(activePlayer.subscribe, activePlayer.getSnapshot);
  if (active || !saved || saved.scope !== epoch) return null;
  const link = (
    <a href={"#/tracks/" + saved.trackId + "?resume=1"} className={compact ? "reel-resume-link" : undefined}
      aria-label={"Continue listening to " + saved.title}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      <span>Continue listening <strong>{saved.title}</strong></span>
      {!compact && <span className="tnum">{formatTime(saved.position)}</span>}
    </a>
  );
  return compact ? link : <div className="resume-listening">{link}</div>;
}
