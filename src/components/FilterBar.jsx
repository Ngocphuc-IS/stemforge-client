import { useId } from "react";
import FilterCombobox from "./FilterCombobox";

const field =
  "w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-graphite/70 focus:border-ink";

function Field({ label, id, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs tracking-wide text-graphite">{label}</label>
      {children}
    </div>
  );
}

// values: { genre, key, bpmMin, bpmMax, sort }. All inputs are controlled by the page.
export default function FilterBar({ values, onChange, bpmError, bpmErrors = {}, activeCount, onClear, options }) {
  const id = useId();
  const set = (name) => (e) => onChange({ ...values, [name]: e.target.value });
  const dirty = Object.values(values).some(value => String(value).trim());

  return (
    <section aria-label="Filters" className="rounded-md border border-line bg-paper p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Field label="Genre" id={`${id}-genre`}>
          <FilterCombobox id={`${id}-genre`} className={field} value={values.genre} onChange={value => onChange({ ...values, genre: value })} placeholder="e.g. Pop or R&B" options={options.genres} describedBy={`${id}-genre-help`} />
        </Field>
        <Field label="Key" id={`${id}-key`}>
          <FilterCombobox id={`${id}-key`} className={field} value={values.key} onChange={value => onChange({ ...values, key: value })} placeholder="e.g. Am or B major" options={options.keys} describedBy={`${id}-key-help`} />
        </Field>
        <Field label="BPM from" id={`${id}-bpm-min`}>
          <input id={`${id}-bpm-min`} className={field} type="text" inputMode="decimal" maxLength={32} value={values.bpmMin} onChange={set("bpmMin")} placeholder="Min" aria-invalid={Boolean(bpmErrors.bpmMin || bpmErrors.range)} aria-describedby={bpmError ? `${id}-bpm-error` : undefined} />
        </Field>
        <Field label="BPM to" id={`${id}-bpm-max`}>
          <input id={`${id}-bpm-max`} className={field} type="text" inputMode="decimal" maxLength={32} value={values.bpmMax} onChange={set("bpmMax")} placeholder="Max" aria-invalid={Boolean(bpmErrors.bpmMax || bpmErrors.range)} aria-describedby={bpmError ? `${id}-bpm-error` : undefined} />
        </Field>
        <Field label="Sort by" id={`${id}-sort`}>
          <select id={`${id}-sort`} className={field} value={values.sort} onChange={set("sort")}>
            <option value="">Newest</option>
            <option value="mostLiked">Most liked</option>
          </select>
        </Field>
      </div>

      <p id={`${id}-genre-help`} className="mt-3 text-xs text-graphite">Choose a suggestion or type a full genre. Pop also finds Pop, R&amp;B; it does not match Disco-Pop.</p>
      <p id={`${id}-key-help`} className="mt-1 text-xs text-graphite">Key spellings such as Am, A min and A minor are equivalent. Filters combine with AND.</p>
      {options.status === "loading" && <p role="status" className="mt-1 text-xs text-graphite">Loading genre and key suggestions…</p>}
      {options.status === "error" && <p role="status" className="mt-1 text-xs text-graphite">Suggestions are unavailable. You can still type a filter. <button type="button" onClick={options.retry} className="underline">Retry suggestions</button></p>}

      {(bpmError || activeCount > 0 || dirty) && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          {bpmError && (
            <p id={`${id}-bpm-error`} role="alert" className="text-drums">
              {bpmError}
            </p>
          )}
          {values.tag && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-xs text-paper">
              Tag: {values.tag}
              <button
                aria-label="Remove tag filter"
                onClick={() => onChange({ ...values, tag: "" })}
                className="ml-1 rounded-full px-1 hover:bg-white/20"
              >
                ×
              </button>
            </span>
          )}
          {dirty && (
            <button onClick={onClear} className="font-medium text-bass underline underline-offset-2 hover:text-ink">
              Clear filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
