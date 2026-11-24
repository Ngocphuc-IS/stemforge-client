import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { loginHref } from "../auth/next";
import { fetchStemDownload, isSafeDownloadUrl } from "../lib/downloadApi";

const SAFETY_MS = 10_000; // a link counts as expired this long before the server's time, so nobody clicks a dying link
const FALLBACK_MS = 290_000; // if the device clock disagrees with the server, trust a local 4m50s deadline instead
const btn = "rounded-sm bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-black disabled:cursor-not-allowed disabled:opacity-50";
const link = "inline-block rounded-sm border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper";

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// What to tell the person, and whether asking again could help. 401 never gets here: the session ends elsewhere.
function explain(err) {
  switch (err.status) {
    case 403:
      return { message: "Downloads are turned off for this track.", retry: false };
    case 404:
      return { message: "This stem or track isn’t available anymore.", retry: false };
    case 422:
      return { message: "This stem was uploaded in a format that can’t be downloaded.", retry: false };
    case 400:
      return { message: "This download can’t be prepared.", retry: false };
    case 401:
      return { message: "Your session ended. Log in again to download.", retry: false };
    default:
      return { message: err.message || "Couldn’t prepare the download.", retry: true };
  }
}

function Row({ stem, item, now, onPrepare }) {
  const expired = item?.phase === "ready" && now >= item.deadline;
  const ready = item?.phase === "ready" && !expired;
  const preparing = item?.phase === "preparing";
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border border-line bg-paper p-3">
      <span className="min-w-0 break-words font-medium">{stem.name}</span>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {ready && (
          <>
            <span className="tnum text-xs text-graphite">Link expires in {mmss(item.deadline - now)}</span>
            <a href={item.url} target="_blank" rel="noreferrer noopener" aria-label={`Download ${stem.name}`} className={link}>
              Download
            </a>
          </>
        )}
        {!ready && (
          <button type="button" className={btn} disabled={preparing} onClick={() => onPrepare(stem)} aria-label={`${expired ? "Prepare again" : item?.phase === "error" && item.retry ? "Try again" : "Prepare download"}: ${stem.name}`}>
            {preparing ? "Preparing…" : expired ? "Prepare again" : item?.phase === "error" && item.retry ? "Try again" : "Prepare download"}
          </button>
        )}
      </div>
      {expired && (
        <p role="status" className="basis-full text-xs text-graphite">
          This link expired. Prepare a new one.
        </p>
      )}
      {item?.phase === "error" && (
        <p role="alert" className="basis-full text-xs text-drums">
          {item.message}
        </p>
      )}
    </li>
  );
}

function Downloads({ track }) {
  const [items, setItems] = useState({}); // stemId -> { phase: "preparing" | "ready" | "error", ... }
  const [now, setNow] = useState(() => Date.now());
  const inflight = useRef(new Map()); // stemId -> AbortController
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const running = inflight.current;
    return () => {
      alive.current = false;
      running.forEach((c) => c.abort()); // leaving the page, another Track or another account: nothing may land afterwards
      running.clear();
    };
  }, []);

  const anyReady = Object.values(items).some((i) => i.phase === "ready");
  useEffect(() => {
    if (!anyReady) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [anyReady]);

  const put = useCallback((id, value) => setItems((m) => ({ ...m, [id]: value })), []);

  const prepare = useCallback(
    async (stem) => {
      const id = stem.stemId;
      if (inflight.current.has(id)) return; // a second click while the request runs does nothing
      const ctrl = new AbortController();
      inflight.current.set(id, ctrl);
      put(id, { phase: "preparing" });
      try {
        const json = await fetchStemDownload(track._id, id, ctrl.signal);
        if (ctrl.signal.aborted || !alive.current) return;
        const d = json?.data;
        const expires = Date.parse(d?.expiresAt);
        // The answer must be for THIS track and stem, and a safe https link with a readable expiry.
        if (!d || d.trackId !== track._id || d.stemId !== id || !isSafeDownloadUrl(d.downloadUrl) || Number.isNaN(expires)) {
          put(id, { phase: "error", message: "The server sent an unexpected answer.", retry: true });
          return;
        }
        const received = Date.now();
        const left = expires - received;
        const deadline = left > 0 && left <= 600_000 ? expires - SAFETY_MS : received + FALLBACK_MS;
        put(id, { phase: "ready", url: d.downloadUrl, deadline });
        setNow(received);
      } catch (err) {
        if (err.name === "AbortError" || ctrl.signal.aborted || !alive.current) return;
        put(id, { phase: "error", ...explain(err) });
      } finally {
        if (inflight.current.get(id) === ctrl) inflight.current.delete(id);
      }
    },
    [track._id, put],
  );

  return (
    <ul className="space-y-2">
      {track.stems.map((s) => (
        <Row key={s.stemId} stem={s} item={items[s.stemId]} now={now} onPrepare={prepare} />
      ))}
    </ul>
  );
}

// Original-file download, one stem at a time. Sits next to the mixer and shares nothing with it:
// a failed or slow download never touches playback, and a refused download never falls back to audioUrl.
export default function StemDownloads({ track }) {
  const { status, epoch } = useAuth();
  let body;
  if (!track.isDownloadable) {
    body = <p className="text-sm text-graphite">Downloads are turned off for this track.</p>;
  } else if (status === "guest") {
    body = (
      <p className="text-sm text-graphite">
        <a href={loginHref()} className="font-medium text-bass underline">
          Log in
        </a>{" "}
        to download the original stems.
      </p>
    );
  } else if (status === "checking" || status === "error") {
    body = <p className="text-sm text-graphite">Checking your session…</p>;
  } else {
    // Keyed by track and account: another Track or account starts clean and the old requests are aborted.
    body = <Downloads key={`${track._id}:${epoch}`} track={track} />;
  }
  return (
    <section aria-label="Download stems" className="space-y-3">
      <div>
        <h2 className="caps text-base">Download stems</h2>
        {track.isDownloadable && status !== "guest" && <p className="mt-1 text-xs text-graphite">Original files. Each link works for 5 minutes.</p>}
      </div>
      {body}
    </section>
  );
}
