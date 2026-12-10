import { useEffect, useRef } from "react";
import { STEM_COLORS, formatTime } from "../lib/visual";
import StudioIcon from "./StudioIcon";

function instrumentIcon(name) {
  if (/drum|perc|beat/i.test(name)) return "drums";
  if (/bass/i.test(name)) return "bass";
  if (/chord|key|piano|synth/i.test(name)) return "keys";
  return "note";
}

// Waveform of one stem. Width is proportional to the stem's length, so a shorter stem visibly ends early.
// Left of the playhead is full colour, right of it is dimmed. After the stem ends the strip is hatched (silent).
function Waveform({ stem, color, totalDuration, time, loop, onSeek }) {
  const canvasRef = useRef(null);
  const widthPct = totalDuration > 0 ? (stem.duration / totalDuration) * 100 : 100;
  const playedPct = totalDuration > 0 ? Math.min(100, (time / totalDuration) * 100) : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !stem.peaks) return;

    function draw() {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const g = canvas.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.fillStyle = color;
      const peaks = stem.peaks;
      const barW = w / peaks.length;
      for (let i = 0; i < peaks.length; i++) {
        const bh = Math.max(2, peaks[i] * (h - 8));
        g.fillRect(i * barW, (h - bh) / 2, Math.max(1, barW - 0.6), bh);
      }
    }

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [stem.peaks, color, widthPct]);

  return (
    <div
      className="stem-waveform relative h-16 cursor-pointer overflow-hidden rounded-sm border border-line bg-chalk/50"
      style={{ "--stem-progress": playedPct + "%" }}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek(((e.clientX - r.left) / r.width) * totalDuration);
      }}
    >
      <canvas ref={canvasRef} style={{ width: `${widthPct}%` }} className="absolute inset-y-0 left-0 h-full" />

      {widthPct < 99.5 && (
        <div
          className="absolute inset-y-0 right-0 flex items-start justify-start p-1.5 text-[11px] text-graphite"
          style={{
            left: `${widthPct}%`,
            backgroundImage: "repeating-linear-gradient(135deg, transparent 0 6px, rgba(27,29,42,0.07) 6px 7px)",
          }}
        >
          silent after {formatTime(stem.duration)}
        </div>
      )}

      {/* dim the part that has not played yet */}
      <div className="stem-unplayed pointer-events-none absolute inset-0 bg-paper/60" aria-hidden="true" />
      {loop.end !== null && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 border-x-2 ${loop.enabled ? "border-ochre/80 bg-amber-200/30" : "border-graphite/35 bg-graphite/5"}`}
          style={{
            left: `${loop.start / totalDuration * 100}%`,
            width: `${(loop.end - loop.start) / totalDuration * 100}%`,
          }}
        />
      )}
      {/* playhead */}
      <div className="stem-playhead pointer-events-none absolute inset-0" aria-hidden="true" />
    </div>
  );
}

export default function StemRow({ stem, index, channelColor, totalDuration, time, loop, engine, onSeek, retrying = false }) {
  const color = channelColor ?? STEM_COLORS[index % STEM_COLORS.length];
  const toggle =
    "stem-toggle inline-flex h-9 shrink-0 items-center justify-center rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper";

  return (
    <div
      className="stem-channel grid gap-3 p-3 md:grid-cols-[18rem_minmax(0,1fr)] md:items-center"
      data-muted={stem.muted}
      data-solo={stem.solo}
      data-silent={Boolean(stem.error) || stem.volume === 0}
      style={{ "--stem-color": color, "--stem-index": index }}
    >
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <h2 data-testid="stem-name" className="flex min-w-0 items-center gap-1.5 text-base font-bold" title={stem.name}>
            <StudioIcon name={instrumentIcon(stem.name)} className="stem-name-icon" />
            <span className="truncate">{stem.name}</span>
          </h2>
          <span className="tnum shrink-0 text-xs text-graphite">{stem.error ? "error" : formatTime(stem.duration)}</span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            aria-pressed={stem.muted}
            aria-label={`Mute ${stem.name}`}
            onClick={() => engine.toggleMute(stem.id)}
            className={toggle}
          >
            Mute
          </button>
          <button
            type="button"
            aria-pressed={stem.solo}
            aria-label={`Solo ${stem.name}`}
            onClick={() => engine.toggleSolo(stem.id)}
            className={toggle}
          >
            Solo
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={stem.volume}
            onChange={(e) => engine.setVolume(stem.id, Number(e.target.value))}
            aria-label={`${stem.name} volume`}
            className="min-w-0 flex-1"
            style={{ accentColor: color }}
          />
        </div>
      </div>

      {stem.error ? (
        <p role="alert" className="rounded-sm border border-drums/40 bg-white p-3 text-sm text-drums">
          {stem.error} <button type="button" className="mt-2 block underline font-semibold disabled:opacity-45" disabled={retrying} onClick={() => engine.retryStem(stem.id)} aria-label={"Retry " + stem.name}>{retrying ? "Retrying..." : "Retry this stem"}</button>
        </p>
      ) : (
        <Waveform stem={stem} color={color} totalDuration={totalDuration} time={time} loop={loop} onSeek={onSeek} />
      )}
    </div>
  );
}
