import { useEffect, useRef } from "react";

function Waveform({ peaks, widthPct, onSeekFraction }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !peaks) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const g = canvas.getContext("2d");
    g.scale(dpr, dpr);
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#6366f1";
    const barW = w / peaks.length;
    for (let i = 0; i < peaks.length; i++) {
      const bh = Math.max(1, peaks[i] * h);
      g.fillRect(i * barW, (h - bh) / 2, Math.max(1, barW - 0.5), bh);
    }
  }, [peaks, widthPct]);

  return (
    <canvas
      ref={ref}
      style={{ width: `${widthPct}%` }}
      className="h-16 cursor-pointer rounded bg-slate-100"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeekFraction((e.clientX - r.left) / r.width, widthPct);
      }}
    />
  );
}

export default function StemRow({ stem, totalDuration, engine }) {
  const widthPct = totalDuration > 0 ? (stem.duration / totalDuration) * 100 : 100;
  const btn = "rounded border px-2 py-1 text-xs font-semibold";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <span className="w-32 truncate font-medium text-slate-900" title={stem.name}>{stem.name}</span>
        <span className="text-xs text-slate-500">{stem.error ? "error" : `${stem.duration.toFixed(2)}s`}</span>
        <button
          onClick={() => engine.toggleMute(stem.id)}
          className={`${btn} ${stem.muted ? "border-red-500 bg-red-500 text-white" : "border-slate-300"}`}
        >M</button>
        <button
          onClick={() => engine.toggleSolo(stem.id)}
          className={`${btn} ${stem.solo ? "border-amber-500 bg-amber-400 text-white" : "border-slate-300"}`}
        >S</button>
        <input
          type="range" min="0" max="1" step="0.01" value={stem.volume}
          onChange={(e) => engine.setVolume(stem.id, Number(e.target.value))}
          aria-label={`${stem.name} volume`}
          className="w-32"
        />
      </div>
      {stem.error ? (
        <p className="rounded bg-red-50 p-2 text-sm text-red-700">{stem.error}</p>
      ) : (
        <Waveform
          peaks={stem.peaks}
          widthPct={widthPct}
          onSeekFraction={(frac, pct) => engine.seek(frac * (pct / 100) * totalDuration)}
        />
      )}
    </div>
  );
}
