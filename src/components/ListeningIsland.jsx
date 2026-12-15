// Lucian UX/UI Prompt #459 - MIT (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#459
import { useState, useSyncExternalStore } from "react";
import { activePlayer } from "../lib/activePlayer";
import { useAuth } from "../auth/useAuth";
import { usePlaybackTime } from "../hooks/useMixer";
import { formatTime } from "../lib/visual";
import { feedbackStore } from "../lib/feedbackStore";
function Island({ player, onClose }) {
  const [open, setOpen] = useState(false), { engine, state, track } = player;
  const time = usePlaybackTime(engine, state);
  async function toggle() { try { if (state.playing) engine.pause(); else await engine.play(); } catch { feedbackStore.push({message:'Could not resume audio. Open the mixer to retry.'}); } }
  return <aside className={'u459-island '+(open?'u459-expanded':'')} aria-label="Now playing">
    <div className="u459-top"><button className="u459-title" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={'Now playing '+track.title}>
      <span className={'u459-eq '+(state.playing?'u459-playing':'')} aria-hidden="true"><i/><i/><i/><i/></span><span>{track.title}</span></button>
      <button onClick={toggle} disabled={state.status !== 'ready'} aria-label={state.playing?'Pause playback':'Resume playback'}>{state.playing?'⏸':'▶'}</button>
      <button onClick={onClose} aria-label="Close player">×</button></div>
    {open && <div className="u459-body"><label className="u459-seek"><span>{formatTime(time)} / {formatTime(state.duration)}</span>
      <input type="range" aria-label="Mini player seek" min="0" max={state.duration||1} step="0.1" value={Math.min(time,state.duration||0)} onChange={e => engine.seek(Number(e.target.value))}/></label>
      <a href={player.href}>Open mixer ↗</a></div>}
  </aside>;
}
export default function ListeningIsland({ visible, onClose }) {
  const player = useSyncExternalStore(activePlayer.subscribe, activePlayer.getSnapshot), { epoch } = useAuth();
  return visible && player?.scope === epoch ? <Island key={player.track._id+epoch} player={player} onClose={onClose}/> : null;
}
