import { useCallback, useEffect, useState } from "react";
import { fetchTracks } from "../lib/api";

// params: { page, limit, q, genre, key, bpmMin, bpmMax, tag, sort }. Empty values are dropped
// by buildTracksQuery, so the request only carries what the API allows.
export function useTracks(params) {
  const [state, setState] = useState({ status: "loading", tracks: [], pagination: null, error: null });
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify(params); // new request only when a value really changes

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: "loading", error: null }));
    fetchTracks(JSON.parse(key), ctrl.signal)
      .then((json) => {
        if (ctrl.signal.aborted) return; // superseded or unmounted: ignore
        setState({ status: "success", tracks: json.data, pagination: json.pagination, error: null });
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted) return;
        setState((s) => ({ ...s, status: "error", error: err.message }));
      });
    return () => ctrl.abort();
  }, [key, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}
