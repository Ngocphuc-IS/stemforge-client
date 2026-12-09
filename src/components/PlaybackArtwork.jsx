import { useSyncExternalStore } from "react";
import CoverArt from "./CoverArt";

const visibleSnapshot = () => document.visibilityState !== "hidden";
const serverSnapshot = () => false;
function subscribeVisibility(notify) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

function usePlaybackActivity(state) {
  const visible = useSyncExternalStore(subscribeVisibility, visibleSnapshot, serverSnapshot);
  const hasSolo = state.stems.some(stem => stem.solo);
  const audible = state.masterVolume > 0 && state.stems.some(stem => !stem.error && !stem.muted && stem.volume > 0 && (!hasSolo || stem.solo));
  return { active: state.playing && audible && visible, audible, playing: state.playing };
}

function Bars() {
  return <span className="playback-bars">{Array.from({ length: 8 }, (_, i) => <span key={i} style={{ animationDelay: `${i * -.13}s`, animationDuration: `${.65 + (i % 3) * .2}s` }} />)}</span>;
}

// Decorative playback feedback, not an analyser or a representation of audio levels.
// Reuse mixer state; create no audio nodes, RAF loops or timers.
export function PlaybackPulse({ state }) {
  const { active } = usePlaybackActivity(state);
  return <span className="transport-pulse" aria-hidden="true" data-active={active}><Bars /></span>;
}

export default function PlaybackArtwork({ track, state }) {
  const { active, audible, playing } = usePlaybackActivity(state);
  return (
    <div className="playback-artwork" data-active={active} data-playing={playing}>
      <div className="playback-disc">
        <div className="playback-cover"><CoverArt track={track} className="aspect-square w-full rounded-lg" /></div>
        <span className="playback-orbit" aria-hidden="true" />
      </div>
      <div className="playback-atmosphere" aria-hidden="true">
        <Bars />
        <span>{playing ? audible ? "Playing" : "Muted" : "Ready"}</span>
      </div>
    </div>
  );
}
