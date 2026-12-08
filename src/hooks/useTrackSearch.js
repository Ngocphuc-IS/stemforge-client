import { useCallback, useEffect, useState } from "react";
import { applyTrackFilterDraft, applyTrackFilterSelection, validateBpmRange } from "../lib/trackFilters";

export function useTrackSearch(initial) {
  const [draft, setDraft] = useState(initial.filters);
  const [selection, setSelection] = useState(() => ({ filters: applyTrackFilterDraft(initial.filters), page: initial.page }));
  useEffect(() => {
    // Apply filters and reset page atomically: never query an old page with new filters.
    const timer = setTimeout(() => setSelection(previous => applyTrackFilterSelection(previous, draft)), 350);
    return () => clearTimeout(timer);
  }, [draft]);
  const setPage = useCallback(page => setSelection(previous => ({ ...previous, page })), []);
  return { draft, setDraft, applied: selection.filters, page: selection.page, setPage, bpm: validateBpmRange(draft) };
}
