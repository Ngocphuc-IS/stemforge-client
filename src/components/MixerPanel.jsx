import { useEffect, useState } from "react";
import { usePlaybackTime } from "../hooks/useMixer";
import StemRow from "./StemRow";

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Transport bar + one row per stem. `engine` and `state` come from useMixer().
export default function MixerPanel({ engine, state }) {
  const time = usePlaybackTime(engine, state);
  const ready = state.status === "ready";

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

  return (
    <section className="space-y-3">
      {state.status === "loading" && <p className="text-sm text-slate-500">Loading and decoding stems…</p>}

      {state.warnings.length > 0 && (
        <ul role="status" className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          {state.warnings.map((w, i) => <li key={i}>⚠ {w}</li>)}
        </ul>
      )}

      {ready && state.duration > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-900 p-3 text-white">
            <button
              className="rounded-lg bg-indigo-500 px-5 py-2 text-sm font-semibold hover:bg-indigo-400"
              onClick={() => (state.playing ? engine.pause() : engine.play())}
            >
              {state.playing ? "Pause" : "Play"}
            </button>
            <button className="rounded-lg border border-white/30 px-4 py-2 text-sm" onClick={() => engine.stop()}>Stop</button>
            <span data-testid="time" className="font-mono text-sm tabular-nums">
              {fmt(time)} / {fmt(state.duration)}
            </span>
            <input
              type="range" min="0" max={state.duration} step="0.01" value={scrub ?? time}
              onChange={(e) => setScrub(Number(e.target.value))}
              aria-label="Seek" className="min-w-40 flex-1"
            />
            <label className="flex items-center gap-2 text-xs">
              Master
              <input
                type="range" min="0" max="1" step="0.01" value={state.masterVolume}
                onChange={(e) => engine.setMasterVolume(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="space-y-3">
            {state.stems.map((s) => (
              <StemRow key={s.id} stem={s} totalDuration={state.duration} engine={engine} />
            ))}
          </div>
        </>
      )}

      {ready && state.duration === 0 && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          None of the stems could be loaded, so there is nothing to play.
        </p>
      )}
    </section>
  );
}
