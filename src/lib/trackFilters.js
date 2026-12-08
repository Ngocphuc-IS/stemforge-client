export const EMPTY_TRACK_FILTERS = Object.freeze({ q: "", genre: "", key: "", bpmMin: "", bpmMax: "", tag: "", sort: "" });

export function getFilterSuggestions(options, value) {
  const text = input => input.toLowerCase().replace(/\s+/g, "").replace(/\u266f/g, "#").replace(/\u266d/g, "b");
  const query = text(value);
  return options.filter(option => text(option).includes(query))
    .sort((a, b) => Number(text(b).startsWith(query)) - Number(text(a).startsWith(query)))
    .slice(0, 20);
}

export function validateBpmRange(filters) {
  const bpmMin = String(filters.bpmMin ?? "").trim();
  const bpmMax = String(filters.bpmMax ?? "").trim();
  const errors = {};
  for (const [name, value] of [["bpmMin", bpmMin], ["bpmMax", bpmMax]]) {
    if (value && (value.length > 32 || !/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0)) {
      errors[name] = `BPM ${name === "bpmMin" ? "from" : "to"} must be a positive decimal number, for example 96 or 96.5.`;
    }
  }
  if (!Object.keys(errors).length && bpmMin && bpmMax && Number(bpmMin) > Number(bpmMax)) {
    errors.range = "BPM from must not be higher than BPM to. The list still uses the last valid range.";
  }
  return { bpmMin, bpmMax, errors };
}

// An invalid draft must never remove a valid BPM filter behind the user's back.
export function applyTrackFilterDraft(draft, previous = EMPTY_TRACK_FILTERS) {
  const next = Object.fromEntries(Object.keys(EMPTY_TRACK_FILTERS).map(name => [name, String(draft[name] ?? "").trim()]));
  const bpm = validateBpmRange(next);
  if (Object.keys(bpm.errors).length) {
    next.bpmMin = previous.bpmMin;
    next.bpmMax = previous.bpmMax;
  }
  return next;
}

export function applyTrackFilterSelection(previous, draft) {
  const filters = applyTrackFilterDraft(draft, previous.filters);
  return JSON.stringify(filters) === JSON.stringify(previous.filters) ? previous : { filters, page: 1 };
}
