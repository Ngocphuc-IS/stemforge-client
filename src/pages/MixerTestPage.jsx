import { useEffect, useState } from "react";
import { useMixer, usePlaybackTime } from "../hooks/useMixer";
import StemRow from "../components/StemRow";

const DEMO = [
  { id: "bass", name: "Bass", url: "/demo/bass.wav" },
  { id: "chords", name: "Chords", url: "/demo/chords.wav" },
  { id: "drums", name: "Drums", url: "/demo/drums.wav" },
  { id: "short-lead", name: "Short lead (5s, test)", url: "/demo/short-lead.wav" },
];

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function MixerTestPage() {
  const { engine, state } = useMixer();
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
  const btn = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-40";

  function onFiles(e) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    engine.load(files.map((f, i) => ({ id: `file-${i}`, name: f.name, file: f })));
    e.target.value = "";
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <h1 className="text-2xl font-bold text-slate-900">Mixer test</h1>
      <p className="text-sm text-slate-600">
        Load 2–4 stems (demo files, or pick your own audio files) and check that they play in sync.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button className={btn} onClick={() => engine.load(DEMO)}>Load demo stems</button>
        <label className={`${btn} cursor-pointer`}>
          Pick audio files (max 4)
          <input type="file" accept="audio/*" multiple className="hidden" onChange={onFiles} />
        </label>
        {state.sampleRate && <span className="text-xs text-slate-500">Sample rate: {state.sampleRate} Hz</span>}
      </div>

      {state.status === "loading" && <p className="text-sm text-slate-500">Loading and decoding…</p>}

      {state.warnings.length > 0 && (
        <ul role="status" className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          {state.warnings.map((w, i) => <li key={i}>⚠ {w}</li>)}
        </ul>
      )}

      {ready && (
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
    </main>
  );
}
