import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useAuth } from "../auth/useAuth";
import { getToken } from "../lib/api";

// One scope per request. `begin()` aborts the previous request of this component and returns
// { signal, stale }. `stale()` is true once the answer must be ignored completely:
// the component was left, a newer request started, or the account changed (Sign out / another login).
// A late answer for the old account therefore never touches the new session.
export function useOwnerRequest() {
  const { epoch } = useAuth();
  const epochRef = useRef(epoch);
  const mounted = useRef(true);
  const run = useRef(0);
  const ctrl = useRef(null);

  useLayoutEffect(() => {
    epochRef.current = epoch;
  }, [epoch]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      run.current += 1;
      ctrl.current?.abort();
    };
  }, []);

  return useCallback(() => {
    const mine = ++run.current;
    const epoch0 = epochRef.current;
    const token0 = getToken();
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    return {
      signal: ctrl.current.signal,
      stale: () => !mounted.current || mine !== run.current || epochRef.current !== epoch0 || getToken() !== token0,
    };
  }, []);
}
