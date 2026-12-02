import { useState } from "react";
import { sharedMixHash } from "../lib/sharedMix";

export default function ShareMixButton({ trackId, engine, ready }) {
  const [status, setStatus] = useState("");
  const [copyLink, setCopyLink] = useState("");

  async function share() {
    setCopyLink("");
    setStatus("");
    const hash = sharedMixHash(trackId, engine.getSnapshot());
    if (!hash) {
      setStatus("Could not create the mix link.");
      return;
    }

    const url = new URL(window.location.href);
    url.search = "";
    url.hash = hash;
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus("Mix link copied.");
    } catch {
      setCopyLink(url.href);
      setStatus("Select and copy the mix link below.");
    }
  }

  return (
    <div className="grid min-w-0 content-start justify-items-start gap-2 sm:max-w-72 sm:justify-items-end">
      <button
        type="button"
        disabled={!ready}
        className="rounded-sm border border-ink px-4 py-2 text-sm font-semibold text-ink enabled:hover:bg-ink enabled:hover:text-paper disabled:opacity-45"
        onClick={share}
      >
        Share this mix
      </button>
      {status && <p role="status" className="text-sm text-graphite">{status}</p>}
      {copyLink && (
        <input
          aria-label="Mix link"
          className="min-w-0 w-full rounded border border-line bg-white p-2 text-sm"
          value={copyLink}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
