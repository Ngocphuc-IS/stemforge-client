import { useState } from "react";
import { formatTime } from "../lib/visual";

function markerLabel(time) {
  if (time === null) return "—";
  const centiseconds = Math.floor(time * 100 + 1e-7);
  return `${formatTime(centiseconds / 100)}.${String(centiseconds % 100).padStart(2, "0")}`;
}

const buttonClass =
  "min-h-9 rounded border border-white/40 px-2.5 text-sm text-paper hover:bg-white/10 disabled:opacity-45";

export default function LoopControls({ engine, loop, commitSeek }) {
  const [error, setError] = useState("");

  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="sr-only">Loop region</legend>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={buttonClass}
          aria-describedby="loop-range"
          onClick={() => {
            setError(engine.setLoopStart(commitSeek()) ? "" : "Set A before the end of the track.");
          }}
        >
          Set A
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={loop.start === null}
          aria-describedby="loop-range"
          onClick={() => {
            setError(engine.setLoopEnd(commitSeek()) ? "" : "Set B at a position after A.");
          }}
        >
          Set B
        </button>
        <button
          type="button"
          className={`${buttonClass} aria-pressed:border-paper aria-pressed:bg-paper aria-pressed:text-ink`}
          aria-pressed={loop.enabled}
          disabled={loop.end === null}
          aria-describedby="loop-range"
          onClick={() => {
            const enable = !loop.enabled;
            commitSeek();
            engine.setLoopEnabled(enable);
            setError("");
          }}
        >
          {loop.enabled && <span aria-hidden="true">✓ </span>}Loop
        </button>
        {loop.start !== null && (
          <button
            type="button"
            className={`${buttonClass} border-transparent underline underline-offset-2`}
            onClick={() => {
              commitSeek();
              engine.clearLoop();
              setError("");
            }}
          >
            Clear
          </button>
        )}
      </div>
      <p id="loop-range" className="tnum mt-1 text-xs text-paper/85" aria-live="polite">
        {loop.start === null
          ? "Seek to a position, then set A."
          : `A ${markerLabel(loop.start)} · B ${markerLabel(loop.end)} · Loop ${loop.enabled ? "on" : "off"}`}
      </p>
      {error && <p role="status" className="mt-1 text-xs text-paper">{error}</p>}
    </fieldset>
  );
}
