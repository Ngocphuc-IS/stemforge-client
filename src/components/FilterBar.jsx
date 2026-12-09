import { useEffect, useId, useState } from "react";
import FilterCombobox from "./FilterCombobox";
import ActiveTrackFilters from "./ActiveTrackFilters";

const field =
  "min-h-11 w-full rounded-lg border border-line bg-white px-3 py-2 text-base text-ink placeholder:text-graphite/80 focus:border-ink";

function Field({ label, id, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-graphite sm:text-sm">{label}</label>
      {children}
    </div>
  );
}

// values: { genre, key, bpmMin, bpmMax, sort }. All inputs are controlled by the page.
export default function FilterBar({ values, applied, onChange, onRemove, bpmError, bpmErrors = {}, onClear, options }) {
  const id = useId();
  const [expanded, setExpanded] = useState(() => window.matchMedia("(min-width: 640px)").matches);
  useEffect(() => {
    const screen = window.matchMedia("(min-width: 640px)");
    const changed = event => {
      if (!event.matches && document.getElementById(`${id}-panel`)?.contains(document.activeElement)) {
        document.getElementById(`${id}-toggle`)?.focus();
      }
      setExpanded(event.matches);
    };
    screen.addEventListener("change", changed);
    return () => screen.removeEventListener("change", changed);
  }, [id]);
  const set = (name) => (e) => onChange({ ...values, [name]: e.target.value });
  const dirty = Object.values(values).some(value => String(value).trim());
  function remove(fields) {
    onRemove(fields);
    const targets = { q: "track-search-title", genre: `${id}-genre`, key: `${id}-key`, bpmMin: `${id}-bpm-min`, sort: `${id}-sort` };
    const target = document.getElementById(targets[fields[0]] || "track-search-title");
    if (target?.getClientRects().length) target.focus();
    else document.getElementById(`${id}-toggle`)?.focus();
  }

  return (
    <section aria-label="Filters" className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
      <button type="button" id={`${id}-toggle`} aria-label="Toggle track filters" aria-expanded={expanded} aria-controls={`${id}-panel`} onClick={() => setExpanded(value => !value)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left text-sm font-semibold sm:hidden">
        <span className="inline-flex items-center gap-2">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 5h14M3 10h14M3 15h14M6 3v4m8 1v4m-6 1v4" /></svg>
          Filters
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-medium text-graphite">{expanded ? "Hide" : "Genre, key, BPM & sort"}<span aria-hidden="true">{expanded ? "−" : "+"}</span></span>
      </button>
      <div id={`${id}-panel`} hidden={!expanded} className="pt-3 sm:pt-0">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Field label="Genre" id={`${id}-genre`}>
          <FilterCombobox id={`${id}-genre`} className={field} value={values.genre} onChange={value => onChange({ ...values, genre: value })} placeholder="e.g. Pop" options={options.genres} describedBy={`${id}-genre-help`} />
        </Field>
        <Field label="Key" id={`${id}-key`}>
          <FilterCombobox id={`${id}-key`} className={field} value={values.key} onChange={value => onChange({ ...values, key: value })} placeholder="e.g. Am" options={options.keys} describedBy={`${id}-key-help`} />
        </Field>
        <Field label="BPM from" id={`${id}-bpm-min`}>
          <input id={`${id}-bpm-min`} className={field} type="text" inputMode="decimal" maxLength={32} value={values.bpmMin} onChange={set("bpmMin")} placeholder="Min" aria-invalid={Boolean(bpmErrors.bpmMin || bpmErrors.range)} aria-describedby={bpmError ? `${id}-bpm-error` : undefined} />
        </Field>
        <Field label="BPM to" id={`${id}-bpm-max`}>
          <input id={`${id}-bpm-max`} className={field} type="text" inputMode="decimal" maxLength={32} value={values.bpmMax} onChange={set("bpmMax")} placeholder="Max" aria-invalid={Boolean(bpmErrors.bpmMax || bpmErrors.range)} aria-describedby={bpmError ? `${id}-bpm-error` : undefined} />
        </Field>
        <Field label="Sort by" id={`${id}-sort`} className="col-span-2 sm:col-span-1">
          <select id={`${id}-sort`} className={field} value={values.sort} onChange={set("sort")}>
            <option value="">Newest</option>
            <option value="mostLiked">Most liked</option>
          </select>
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 text-xs">
        <details className="min-w-0 flex-1 text-graphite">
          <summary className="w-fit cursor-pointer rounded-sm py-1 font-medium hover:text-ink">Filter tips</summary>
          <p id={`${id}-genre-help`} className="mt-2">Choose a suggestion or type a full genre. Pop includes Pop, R&amp;B, but not Disco-Pop alone.</p>
          <p id={`${id}-key-help`} className="mt-1">Am, A min and A minor are equivalent. Conditions combine with AND. BPM accepts positive decimals.</p>
        </details>
        {dirty && <button type="button" onClick={onClear} className="shrink-0 rounded-sm py-1 font-medium text-ink underline underline-offset-2">Clear filters</button>}
      </div>
      {options.status === "loading" && <p role="status" className="mt-1 text-xs text-graphite">Loading genre and key suggestions…</p>}
      {options.status === "error" && <p role="status" className="mt-1 text-xs text-graphite">Suggestions are unavailable. You can still type a filter. <button type="button" onClick={options.retry} className="underline">Retry suggestions</button></p>}
      </div>

      {bpmError && <p id={`${id}-bpm-error`} role="alert" className="mt-3 text-sm text-drums">{bpmError}</p>}
      <ActiveTrackFilters filters={applied} onRemove={remove} />
    </section>
  );
}
