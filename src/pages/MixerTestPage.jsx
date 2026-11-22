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
  const btn =
    "rounded-sm border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper";

  function onFiles(e) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    engine.load(files.map((f, i) => ({ id: `file-${i}`, name: f.name, file: f })));
    e.target.value = "";
  }

  return (
    <div className="space-y-5">
      <a href="#/" className="inline-flex items-center gap-1.5 py-4 text-sm font-medium text-graphite hover:text-ink">
        ← Back to Explore
      </a>
      <h1 className="text-3xl font-bold tracking-tight">Mixer test</h1>
      <p className="max-w-prose text-graphite">
        Load 2 to 4 stems, either the demo files or your own audio files, and check that they play in sync.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button className={btn} onClick={() => engine.load(DEMO)}>
          Load demo stems
        </button>
        <label className={`${btn} cursor-pointer`}>
          Pick audio files (max 4)
          <input type="file" accept="audio/*" multiple className="hidden" onChange={onFiles} />
        </label>
        {state.sampleRate && <span className="tnum text-xs text-graphite">Sample rate: {state.sampleRate} Hz</span>}
      </div>
      <MixerPanel engine={engine} state={state} />
    </div>
  );
}
