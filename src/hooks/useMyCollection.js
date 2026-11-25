import { useCallback, useEffect, useRef, useState } from "react";
import { fetchLikedTracks } from "../lib/collectionApi";

// The signed-in account's liked tracks. Same shape as useMyTracks.
// The result remembers which request it answers: a changed page (or a reload) shows "loading" until ITS answer
// arrives, so an old answer can never be shown, nor drive navigation, for a newer selection.
export function useMyCollection({ page, limit }) {
  const [res, setRes] = useState(null); // { key, tracks, pagination } or { key, error }
  const [nonce, setNonce] = useState(0);
  const key = `${page}:${limit}:${nonce}`;
  const latest = useRef(key); // the request whose answer is wanted: an answer for any other one is dropped

  useEffect(() => {
    latest.current = key;
    const ctrl = new AbortController();
    fetchLikedTracks({ page, limit }, ctrl.signal)
      .then((json) => {
        if (ctrl.signal.aborted || latest.current !== key) return;
        setRes({ key, tracks: Array.isArray(json?.data) ? json.data : [], pagination: json?.pagination ?? null });
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted || latest.current !== key) return;
        setRes({ key, error: err.message, status: err.status });
      });
    return () => ctrl.abort();
  }, [key, page, limit]);

  const current = res && res.key === key ? res : null;
  const status = !current ? "loading" : current.error ? "error" : "success";
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return {
    status,
    // Rows and pagination of the answer to THIS request only (the previous list stays on screen, dimmed, while a new one loads).
    tracks: res?.tracks ?? [],
    pagination: res?.pagination ?? null,
    answered: current !== null,
    error: current?.error ?? null,
    reload,
  };
}
