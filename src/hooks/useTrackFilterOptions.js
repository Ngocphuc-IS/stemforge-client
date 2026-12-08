import { useCallback, useEffect, useState } from "react";
import { fetchTrackFilterOptions } from "../lib/api";

export function useTrackFilterOptions() {
  const [result, setResult] = useState(null);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchTrackFilterOptions(ctrl.signal).then(({ data }) => {
      if (ctrl.signal.aborted) return;
      if (!Array.isArray(data?.genres) || !Array.isArray(data?.keys)) throw new Error("Invalid filter suggestions.");
      setResult({ nonce, genres: data.genres.filter(value => typeof value === "string"), keys: data.keys.filter(value => typeof value === "string") });
    }).catch(error => {
      if (ctrl.signal.aborted || error.name === "AbortError") return;
      setResult({ nonce, error: true, genres: [], keys: [] });
    });
    return () => ctrl.abort();
  }, [nonce]);
  const current = result?.nonce === nonce ? result : null;
  const retry = useCallback(() => setNonce(n => n + 1), []);
  return { genres: current?.genres ?? [], keys: current?.keys ?? [], status: !current ? "loading" : current.error ? "error" : "success", retry };
}
