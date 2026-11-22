import { useEffect, useState } from "react";
import { usePlaybackTime } from "../hooks/useMixer";
import { formatTime } from "../lib/visual";
import StemRow from "./StemRow";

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

// Transport bar + one channel strip per stem. `engine` and `state` come from useMixer().
export default function MixerPanel({ engine, state }) {
  const time = usePlaybackTime(engine, state);
  const ready = state.status === "ready";
  const playable = ready && state.duration > 0;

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

  // Space = play / pause, unless the user is typing or pressing a control.
  useEffect(() => {
    if (!playable) return;
    function onKey(e) {
      if (e.code !== "Space" || e.repeat) return;
      const tag = e.target?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag)) return;
      e.preventDefault();
      if (engine.playing) engine.pause();
      else engine.play();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [engine, playable]);

  return (
    <section aria-label="Mixer" className="space-y-3">
      {state.status === "loading" && (
        <p role="status" className="rounded-md border border-line bg-paper p-4 text-sm text-graphite">
          Loading and decoding stems…
        </p>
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

      {playable && (
        <>
          <div className="sticky top-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md bg-ink p-3 text-paper shadow-[0_8px_20px_-10px_rgba(27,29,42,0.6)] sm:flex-nowrap">
            <button
              aria-label={state.playing ? "Pause" : "Play"}
              title={state.playing ? "Pause (Space)" : "Play (Space)"}
              onClick={() => (state.playing ? engine.pause() : engine.play())}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-paper text-ink hover:bg-white"
            >
              {state.playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
              aria-label="Stop"
              title="Stop"
              onClick={() => engine.stop()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 text-paper hover:bg-white/10"
            >
              <StopIcon />
            </button>
            <span data-testid="time" className="tnum shrink-0 text-sm">
              {formatTime(time)} / {formatTime(state.duration)}
            </span>
            <input
              type="range"
              min="0"
              max={state.duration}
              step="0.01"
              value={scrub ?? time}
              onChange={(e) => setScrub(Number(e.target.value))}
              aria-label="Seek"
              className="order-last min-w-0 basis-full sm:order-none sm:basis-auto sm:flex-1"
              style={{ accentColor: "#fafbfc" }}
            />
            <label className="ml-auto flex items-center gap-2 text-xs text-paper/80 sm:ml-0">
              Master
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.masterVolume}
                onChange={(e) => engine.setMasterVolume(Number(e.target.value))}
                aria-label="Master volume"
                className="w-24"
                style={{ accentColor: "#fafbfc" }}
              />
            </label>
          </div>

          <div className="space-y-3">
            {state.stems.map((s, i) => (
              <StemRow key={s.id} stem={s} index={i} totalDuration={state.duration} time={time} engine={engine} />
            ))}
          </div>
        </>
      )}

      {ready && state.duration === 0 && (
        <p role="alert" className="rounded-md border border-drums/40 bg-white p-4 text-sm text-drums">
          None of the stems could be loaded, so there is nothing to play. Check the messages above.
        </p>
      )}
    </section>
  );
}
