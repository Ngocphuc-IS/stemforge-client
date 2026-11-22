const field =
  "w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-graphite/70 focus:border-ink";

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs tracking-wide text-graphite">{label}</span>
      {children}
    </label>
  );
}

// values: { genre, key, bpmMin, bpmMax, sort }. All inputs are controlled by the page.
export default function FilterBar({ values, onChange, bpmError, activeCount, onClear }) {
  const set = (name) => (e) => onChange({ ...values, [name]: e.target.value });

  return (
    <section aria-label="Filters" className="rounded-md border border-line bg-paper p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Field label="Genre">
          <input className={field} value={values.genre} onChange={set("genre")} placeholder="Any genre" />
        </Field>
        <Field label="Key">
          <input className={field} value={values.key} onChange={set("key")} placeholder="Any key" />
        </Field>
        <Field label="BPM from">
          <input className={field} type="number" inputMode="numeric" min="1" value={values.bpmMin} onChange={set("bpmMin")} placeholder="Min" />
        </Field>
        <Field label="BPM to">
          <input className={field} type="number" inputMode="numeric" min="1" value={values.bpmMax} onChange={set("bpmMax")} placeholder="Max" />
        </Field>
        <Field label="Sort by">
          <select className={field} value={values.sort} onChange={set("sort")}>
            <option value="">Newest</option>
            <option value="mostLiked">Most liked</option>
          </select>
        </Field>
      </div>

      {(bpmError || activeCount > 0 || values.tag) && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          {bpmError && (
            <p role="alert" className="text-drums">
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
          {activeCount > 0 && (
            <button onClick={onClear} className="font-medium text-bass underline underline-offset-2 hover:text-ink">
              Clear filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
