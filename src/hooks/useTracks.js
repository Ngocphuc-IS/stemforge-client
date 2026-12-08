import { useCallback, useEffect, useState } from "react";
import { fetchTracks } from "../lib/api";

// params: { page, limit, q, genre, key, bpmMin, bpmMax, tag, sort }. Empty values are dropped
// by buildTracksQuery, so the request only carries what the API allows.
export function useTracks(params) {
  const [state, setState] = useState(null);
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify([params, nonce]); // answers belong to one exact filter/page/reload

  useEffect(() => {
    const ctrl = new AbortController();
    fetchTracks(JSON.parse(key)[0], ctrl.signal)
      .then((json) => {
        if (ctrl.signal.aborted) return; // superseded or unmounted: ignore
        setState({ key, tracks: json.data, pagination: json.pagination });
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted) return;
        setState({ key, error: err.message });
      });
    return () => ctrl.abort();
  }, [key]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const current = state?.key === key ? state : null;
  return {
    status: !current ? "loading" : current.error ? "error" : "success",
    tracks: state?.tracks ?? [], pagination: state?.pagination ?? null,
    error: current?.error ?? null, reload,
  };
}
