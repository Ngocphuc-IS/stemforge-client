import { useCallback, useEffect, useState } from "react";
import { fetchTracks } from "../lib/api";

export function useTracks({ page, limit = 12 }) {
  const [state, setState] = useState({ status: "loading", tracks: [], pagination: null, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: "loading", error: null }));
    fetchTracks({ page, limit }, ctrl.signal)
      .then((json) => {
        if (ctrl.signal.aborted) return; // superseded or unmounted: ignore
        setState({ status: "success", tracks: json.data, pagination: json.pagination, error: null });
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted) return;
        setState((s) => ({ ...s, status: "error", error: err.message }));
      });
    return () => ctrl.abort();
  }, [page, limit, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}
