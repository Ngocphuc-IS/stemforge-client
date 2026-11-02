import { useEffect, useRef, useState } from "react";
import { getToken, setTrackLike } from "../lib/api";

function Heart({ filled }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

// compact: small heart + count for cards. Default: labelled button for the detail page.
export default function LikeButton({ trackId, initialLiked, initialCount, compact = false }) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function say(text) {
    setMsg(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 3000);
  }

  async function toggle() {
    if (!getToken()) {
      say("Log in to like tracks.");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const json = await setTrackLike(trackId, !liked);
      setLiked(json.data.isLiked); // like/unlike responses use `isLiked` (not `likedByMe`)
      setCount(json.data.likesCount);
    } catch (err) {
      say(err.status === 401 ? "Your session expired. Log in again to like." : err.message);
    } finally {
      setBusy(false);
    }
  }

  const tone = liked
    ? "border-drums bg-drums text-white"
    : "border-line bg-paper text-ink hover:border-ink";

  return (
    <div className="relative">
      <button
        onClick={toggle}
        disabled={busy}
        aria-pressed={liked}
        aria-label={liked ? `Unlike (${count} likes)` : `Like (${count} likes)`}
        className={`flex items-center gap-1.5 rounded-full border transition-colors disabled:opacity-60 ${tone} ${
          compact ? "px-2.5 py-1 text-xs font-medium" : "px-4 py-1.5 text-sm font-medium"
        }`}
      >
        <Heart filled={liked} />
        <span className="tnum">{count}</span>
        {!compact && <span>{liked ? "Liked" : "Like"}</span>}
      </button>
      {msg && (
        <span
          role="status"
          className={`absolute z-30 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs text-paper shadow-lg ${
            compact ? "bottom-full right-0 mb-1.5" : "left-full top-1/2 ml-3 -translate-y-1/2"
          }`}
        >
          {msg}
        </span>
      )}
    </div>
  );
}
