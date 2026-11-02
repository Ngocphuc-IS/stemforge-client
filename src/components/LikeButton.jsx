import { useState } from "react";
import { getToken, setTrackLike } from "../lib/api";

export default function LikeButton({ trackId, initialLiked, initialCount }) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function toggle() {
    if (!getToken()) {
      setMsg("Log in to like tracks.");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const json = await setTrackLike(trackId, !liked);
      setLiked(json.data.isLiked); // like/unlike responses use `isLiked` (not `likedByMe`)
      setCount(json.data.likesCount);
    } catch (err) {
      setMsg(err.status === 401 ? "Your session expired. Log in again to like." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={toggle}
        disabled={busy}
        aria-pressed={liked}
        className={`rounded-full border px-4 py-1.5 text-sm font-medium disabled:opacity-50 ${
          liked ? "border-pink-500 bg-pink-500 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
        }`}
      >
        {liked ? "♥ Liked" : "♡ Like"} · {count}
      </button>
      {msg && <span role="alert" className="text-sm text-red-600">{msg}</span>}
    </div>
  );
}
