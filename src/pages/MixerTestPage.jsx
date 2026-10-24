import { useMixer } from "../hooks/useMixer";
import MixerPanel from "../components/MixerPanel";

const DEMO = [
  { id: "bass", name: "Bass", url: "/demo/bass.wav" },
  { id: "chords", name: "Chords", url: "/demo/chords.wav" },
  { id: "drums", name: "Drums", url: "/demo/drums.wav" },
  { id: "short-lead", name: "Short lead (5s, test)", url: "/demo/short-lead.wav" },
];

export default function MixerTestPage() {
  const { engine, state } = useMixer();
  const btn = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100";

  function onFiles(e) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    engine.load(files.map((f, i) => ({ id: `file-${i}`, name: f.name, file: f })));
    e.target.value = "";
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <a href="#/" className="text-sm text-indigo-600 hover:underline">← Back to tracks</a>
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
      <MixerPanel engine={engine} state={state} />
    </main>
  );
}
