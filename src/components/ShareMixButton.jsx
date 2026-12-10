import { useRef, useState } from "react";
import { sharedMixHash } from "../lib/sharedMix";
import { useOwnerRequest } from "../hooks/useOwnerRequest";

export default function ShareMixButton({ trackId, engine, ready, onFeedback }) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const begin = useOwnerRequest();
  async function share() {
    if (lock.current) return;
    const request = begin();
    onFeedback(null);
    const hash = sharedMixHash(trackId, engine.getSnapshot());
    if (!hash) { onFeedback({ message: "Could not create the mix link." }); return; }
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = hash;
    lock.current = true;
    setBusy(true);
    try {
      await navigator.clipboard.writeText(url.href);
      if (!request.stale()) onFeedback({ message: "Mix link copied." });
    } catch {
      if (!request.stale()) onFeedback({ message: "Select and copy the mix link below.", copyLink: url.href });
    } finally {
      lock.current = false;
      if (!request.stale()) setBusy(false);
    }
  }
  return <button type="button" disabled={!ready || busy}
    className="min-h-11 rounded-sm border border-ink px-4 py-2 text-sm font-semibold text-ink enabled:hover:bg-ink enabled:hover:text-paper disabled:opacity-45"
    onClick={share}>Share this mix</button>;
}
