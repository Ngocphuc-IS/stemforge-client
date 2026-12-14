import { useEffect, useRef, useState } from "react";
import { getToken, setTrackLike } from "../lib/api";
import { loginHref } from "../auth/next";

function Heart({ filled }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

// compact: small heart + count for cards. Default: labelled button for the detail page.
export default function LikeButton({ trackId, initialLiked, initialCount, compact = false,
  liveCount = null, membershipRevision = 0, onMutationStart, onMutationSettled, onMutationSuccess, renderControl: Control, controlProps }) {
  const serverLiked = Boolean(initialLiked);
  const serverCount = Number.isFinite(initialCount) ? initialCount : 0;
  const [liked, setLiked] = useState(serverLiked);
  const [count, setCount] = useState(serverCount);
  const realtimeCount = Number.isSafeInteger(liveCount) && liveCount >= 0 ? liveCount : null;
  const [seen, setSeen] = useState({ liked: serverLiked, count: serverCount, revision: membershipRevision, live: null });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { text, withLogin }
  const timer = useRef(null);
  const busyRef = useRef(false); // blocks a second click before React has re-rendered
  const alive = useRef(true);

  // The list or track was loaded again and the server says something new: show that.
  if (seen.liked !== serverLiked || seen.count !== serverCount || seen.revision !== membershipRevision || seen.live !== realtimeCount) {
    setSeen({ liked: serverLiked, count: serverCount, revision: membershipRevision, live: realtimeCount });
    if (seen.liked !== serverLiked || seen.revision !== membershipRevision) setLiked(serverLiked);
    // Retain the latest counter if realtime goes offline, without changing the REST-owned heart.
    if (realtimeCount !== null) setCount(realtimeCount);
    else if (seen.count !== serverCount) setCount(serverCount);
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  function say(text, withLogin = false) {
    setMsg({ text, withLogin });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 5000);
  }

  async function toggle() {
    if (busyRef.current) return;
    if (!getToken()) {
      say("Log in to like tracks.", true);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setMsg(null);
    onMutationStart?.();
    try {
      const json = await setTrackLike(trackId, !liked);
      // The server DID change. Tell the owner of this button even when the button is gone (its card was
      // unmounted by a page change): a list that depends on likes must refetch. `gone` says which case it is.
      onMutationSuccess?.(json.data, !alive.current);
      if (!alive.current) return; // page or account changed meanwhile: this answer is not for this screen
      // like/unlike responses use `isLiked` (not `likedByMe`); the server's answer is the truth.
      setLiked(Boolean(json.data.isLiked));
      setCount(json.data.likesCount);
    } catch (err) {
      if (!alive.current || err.name === "AbortError") return;
      if (err.status === 401) say("Your session expired. Log in again to like.", true);
      else if (err.status === 404) say("This track is no longer available.");
      else say(err.message || "Couldn’t update the like. Try again.");
    } finally {
      busyRef.current = false;
      if (alive.current) {
        setBusy(false);
        onMutationSettled?.();
      }
    }
  }

  const tone = liked
    ? "border-drums bg-drums text-white"
    : "border-line bg-paper text-ink hover:border-ink";
  const displayedCount = realtimeCount ?? count;

  if (Control) return <Control {...controlProps} liked={liked} count={displayedCount} busy={busy} toggle={toggle} message={msg}/>;

  return (
    <div className={compact ? "" : "relative"}>
      <button
        onClick={toggle}
        disabled={busy}
        aria-pressed={liked}
        aria-label={liked ? `Unlike (${displayedCount} likes)` : `Like (${displayedCount} likes)`}
        className={`flex items-center gap-1.5 rounded-full border transition-colors disabled:opacity-60 ${tone} ${
          compact ? "min-h-11 min-w-11 justify-center px-2.5 py-2 text-xs font-medium" : "min-h-11 px-4 py-2 text-sm font-medium"
        }`}
      >
        <Heart filled={liked} />
        <span className="tnum">{displayedCount}</span>
        {!compact && <span>{liked ? "Liked" : "Like"}</span>}
      </button>
      {msg && (
        <span
          role="status"
          // Compact (cards): spans the card, so the card's overflow-hidden never cuts it.
          // Default (detail page): under the button on phones, beside it from sm up.
          className={`absolute z-30 rounded-sm bg-ink px-2.5 py-1.5 text-xs text-paper shadow-lg ${
            compact
              ? "inset-x-2 bottom-12 text-center"
              : "left-0 top-full mt-2 w-max max-w-[min(16rem,calc(100vw-2rem))] sm:left-full sm:top-1/2 sm:ml-3 sm:mt-0 sm:-translate-y-1/2 sm:whitespace-nowrap"
          }`}
        >
          {msg.text}
          {msg.withLogin && (
            <>
              {" "}
              <a href={loginHref()} className="font-medium underline underline-offset-2">
                Log in
              </a>
            </>
          )}
        </span>
      )}
    </div>
  );
}
