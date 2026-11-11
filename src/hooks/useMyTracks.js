import { useCallback, useEffect, useState } from "react";
import { fetchMyTracks } from "../lib/api";

// The signed-in account's tracks (public and private). Only page and limit exist on this endpoint.
// The result remembers which request it answers, so a changed page shows "loading" without
// setting state inside the effect, and an old answer can never be shown for a newer page.
export function useMyTracks({ page, limit }) {
  const [res, setRes] = useState(null); // { key, tracks, pagination } or { key, error }
  const [nonce, setNonce] = useState(0);
  const key = `${page}:${limit}:${nonce}`;

  useEffect(() => {
    const ctrl = new AbortController();
    fetchMyTracks({ page, limit }, ctrl.signal)
      .then((json) => {
        if (ctrl.signal.aborted) return;
        setRes({ key, tracks: json.data ?? [], pagination: json.pagination ?? null });
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted) return;
        setRes({ key, error: err.message, status: err.status });
      });
    return () => ctrl.abort();
  }, [key, page, limit]);

  const current = res && res.key === key ? res : null;
  const status = !current ? "loading" : current.error ? "error" : "success";
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return {
    status,
    tracks: res?.tracks ?? [],
    pagination: res?.pagination ?? null,
    error: current?.error ?? null,
    reload,
  };
}
