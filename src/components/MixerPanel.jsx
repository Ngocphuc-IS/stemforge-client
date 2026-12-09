import { useCallback, useEffect, useState } from "react";
import { usePlaybackTime } from "../hooks/useMixer";
import { formatTime } from "../lib/visual";
import LoopControls from "./LoopControls";
import StemRow from "./StemRow";
import { PlaybackPulse } from "./PlaybackArtwork";
import MixerDock from "./MixerDock";
import { useAppearance } from "../hooks/useChristmasSeason";

const studioColors = {
  dark: ["#ffa293", "#b5c5ff", "#46dfb1", "#f4cd88"],
  light: ["#ad3f32", "#425bb7", "#087058", "#845900"],
  christmas: ["#aa3046", "#215c75", "#23634b", "#8b5a0d"],
};

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}
function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

function SkipIcon({ previous = false }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <g transform={previous ? "translate(24 0) scale(-1 1)" : undefined}>
        <path d="M5 5v14l11-7z" />
        <rect x="17" y="5" width="3" height="14" rx="1" />
      </g>
    </svg>
  );
}

function MixerWorkspace({ engine, state, navigation }) {
  const appearance = useAppearance();
  const time = usePlaybackTime(engine, state);
  const { loop, duration } = state;
  // While the user drags the slider we show their value, and only seek once they pause (no restart storm).
  const [scrub, setScrub] = useState(null);
  useEffect(() => {
    if (scrub === null) return;
    const id = setTimeout(() => {
      engine.seek(scrub);
      setScrub(null);
    }, 150);
    return () => clearTimeout(id);
  }, [scrub, engine]);

  const seekTo = useCallback((position) => {
    setScrub(null);
    engine.seek(position);
  }, [engine]);

  const commitSeek = useCallback(() => {
    if (scrub === null) return engine.currentTime;
    seekTo(scrub);
    return scrub;
  }, [engine, scrub, seekTo]);

  const togglePlayback = useCallback(() => {
    commitSeek();
    if (engine.playing) engine.pause();
    else engine.play();
  }, [engine, commitSeek]);

  // Space = play / pause, unless the user is typing or pressing a control.
  useEffect(() => {
    function onKey(e) {
      if (e.code !== "Space" || e.repeat) return;
      const tag = e.target?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag)) return;
      e.preventDefault();
      togglePlayback();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlayback]);

  const startPercent = (loop.start ?? 0) / duration * 100;
  const endPercent = (loop.end ?? 0) / duration * 100;
  const playingLabel = state.playing ? "Pause" : "Play";
  function skip(key, label, id) {
    return {
      key, label, help: key === "previous" ? "Previous track" : "Next track", icon: <SkipIcon previous={key === "previous"} />,
      disabled: !id, onClick: () => { if (id) window.location.hash = "#/tracks/" + id; },
    };
  }
  const controls = [
    ...(navigation ? [skip("previous", "Prev", navigation.previous)] : []),
    { key: "play", icon: state.playing ? <PauseIcon /> : <PlayIcon />, label: playingLabel, onClick: togglePlayback },
    ...(navigation ? [skip("next", "Next", navigation.next)] : []),
    { key: "stop", icon: <StopIcon />, label: "Stop", onClick: () => { setScrub(null); engine.stop(); } },
  ];

  return (
    <div className="mixer-workspace studio-reveal rounded-lg border border-line bg-paper shadow-sm">
      <div className="mixer-transport relative z-20 space-y-3 rounded-t-lg bg-ink p-3 text-paper md:sticky md:top-0">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <MixerDock controls={controls} />
          <div className="flex items-center gap-3">
            <span data-testid="time" className="tnum whitespace-nowrap text-sm">
              {formatTime(scrub ?? time)} / {formatTime(duration)}
            </span>
            <PlaybackPulse state={state} />
          </div>
          <label className="flex items-center gap-2 text-xs text-paper/85">
            Master
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={state.masterVolume}
              onChange={(e) => engine.setMasterVolume(Number(e.target.value))}
              aria-label="Master volume"
              className="mixer-range w-20 sm:w-24"
            />
          </label>
        </div>
        <div className="grid items-center gap-3 border-t border-white/20 pt-3 md:grid-cols-[18rem_minmax(0,1fr)]">
          <LoopControls engine={engine} loop={loop} commitSeek={commitSeek} />
          <div className="min-w-0">
            {loop.start !== null && <div aria-hidden="true" className="mixer-loop-markers relative mx-2 h-3 rounded-sm">
              {loop.end !== null && (
                <span
                  className={`absolute inset-y-0 rounded-sm ${loop.enabled ? "bg-amber-200" : "bg-white/50"}`}
                  style={{ left: `${startPercent}%`, width: `${endPercent - startPercent}%` }}
                />
              )}
              {loop.start !== null && (
                <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${startPercent}%` }} />
              )}
              {loop.end !== null && (
                <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${endPercent}%` }} />
              )}
            </div>}
            <input
              type="range"
              min="0"
              max={duration}
              step="0.01"
              value={scrub ?? time}
              onChange={(e) => setScrub(Number(e.target.value))}
              onBlur={commitSeek}
              aria-label="Seek"
              className="mixer-range block h-7 w-full min-w-0"
            />
            <div className="tnum flex justify-between px-2 text-xs text-paper/85" aria-hidden="true">
              <span>0:00</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="divide-y divide-line">
        {state.stems.map((stem, index) => (
          <StemRow
            key={stem.id}
            stem={stem}
            index={index}
            channelColor={studioColors[appearance]?.[index]}
            totalDuration={duration}
            time={scrub ?? time}
            loop={loop}
            engine={engine}
            onSeek={seekTo}
          />
        ))}
      </div>
    </div>
  );
}

// Transport bar + one channel strip per stem. `engine` and `state` come from useMixer().
export default function MixerPanel({ engine, state, stemCount = state.stems.length, navigation }) {
  const ready = state.status === "ready";

  return (
    <section aria-label="Mixer" className="mixer-panel space-y-3" data-playing={state.playing} data-master-muted={state.masterVolume === 0} data-has-solo={state.stems.some(stem => stem.solo)}>
      {state.status === "loading" && (
        <div className="studio-skeleton rounded-xl border border-line bg-paper p-4" aria-busy="true">
          <p role="status" className="text-sm text-graphite">Loading and decoding stems…</p>
          <div aria-hidden="true" className="mt-3 space-y-2">
            {Array.from({ length: stemCount }, (_, index) => (
              <div key={index} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-4">
                <div className="h-3 rounded bg-stone" /><div className="h-9 rounded bg-stone" />
              </div>
            ))}
          </div>
        </div>
      )}

      {state.warnings.length > 0 && (
        <ul role="status" className="space-y-1 rounded-md border border-lead/50 bg-white p-3 text-sm text-ink">
          {state.warnings.map((w, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden="true" className="text-lead">⚠</span>
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}

      {ready && state.duration > 0 && <MixerWorkspace engine={engine} state={state} navigation={navigation} />}

      {ready && state.duration === 0 && (
        <p role="alert" className="rounded-md border border-drums/40 bg-white p-4 text-sm text-drums">
          None of the stems could be loaded, so there is nothing to play. Check the messages above.
        </p>
      )}
    </section>
  );
}
