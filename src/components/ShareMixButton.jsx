import LiquidButton from "./buttons/LiquidButton";
import { useEffect, useRef, useState } from "react";
import { sharedMixHash } from "../lib/sharedMix";
import { useOwnerRequest } from "../hooks/useOwnerRequest";

export default function ShareMixButton({ trackId, engine, ready, onFeedback }) {
  const [busy, setBusy] = useState(false);
  const [copied,setCopied] = useState(false);
  useEffect(()=>{if(!copied)return;const timer=setTimeout(()=>setCopied(false),2500);return()=>clearTimeout(timer);},[copied]);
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
      if (!request.stale()) { setCopied(true); onFeedback({ message: "Mix link copied." }); }
    } catch {
      if (!request.stale()) onFeedback({ message: "Select and copy the mix link below.", copyLink: url.href });
    } finally {
      lock.current = false;
      if (!request.stale()) setBusy(false);
    }
  }
  return <LiquidButton disabled={!ready} state={busy?"loading":copied?"success":"idle"} successLabel="Copied" onClick={share}>Share this mix</LiquidButton>;
}
