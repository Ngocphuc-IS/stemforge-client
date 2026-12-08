import { useId } from "react";
import { getActiveTrackFilterChips } from "../lib/trackFilters";

export default function ActiveTrackFilters({ filters, onRemove }) {
  const id = useId();
  const chips = getActiveTrackFilterChips(filters);
  if (!chips.length) return null;
  return (
    <div role="group" aria-label="Applied filters" className="mt-3 flex min-w-0 flex-wrap items-center gap-2 border-t border-line pt-3">
      <span className="text-xs font-medium text-graphite">Applied:</span>
      {chips.map(chip => (
        <button
          type="button" key={chip.id} onClick={() => onRemove(chip.fields)}
          aria-label={`Remove ${chip.name} filter`}
          aria-describedby={`${id}-${chip.id}`}
          className="inline-flex min-h-8 max-w-full items-center gap-2 rounded-full border border-ink/20 bg-white px-3 py-1 text-xs font-medium text-ink hover:border-ink hover:bg-stone"
          title={chip.label}
        >
          <span id={`${id}-${chip.id}`} className="max-w-[15rem] truncate">{chip.label}</span>
          <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden="true"><path d="m3 3 6 6m0-6-6 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </button>
      ))}
    </div>
  );
}
