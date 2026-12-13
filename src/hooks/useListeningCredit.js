import { useEffect } from "react";
import { useAuth } from "../auth/useAuth";
import { apiFetch, getToken } from "../lib/api";
import { ListeningReporter } from "../lib/listeningReporter";
export function useListeningCredit(trackId, engine, enabled) {
  const { status, epoch } = useAuth();
  useEffect(() => {
    const token = getToken();
    if (!enabled || status !== "authed" || !token) return;
    const controller = new AbortController();
    const reporter = new ListeningReporter({ engine, requestId: crypto.randomUUID(),
      send: (sessionId, body) => {
        if (controller.signal.aborted || token !== getToken()) throw new DOMException("Old session", "AbortError");
        const path = sessionId ? "/api/insights/sessions/" + sessionId + "/heartbeat" : "/api/insights/sessions";
        return apiFetch(path, { method: "POST", auth: "required", body: sessionId ? body : { ...body, trackId },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
      } });
    const unsubscribe = engine.subscribe(() => reporter.sample());
    const timer = setInterval(() => {
      void reporter.tick().catch(() => reporter.stop()).finally(() => {
        if (!reporter.active) clearInterval(timer);
      });
    }, 1000);
    return () => { reporter.stop(); clearInterval(timer); unsubscribe(); controller.abort(); };
  }, [trackId, engine, enabled, status, epoch]);
}
