import { useEffect, useState } from "react";
import { fetchTrack } from "../lib/api";
import { useMixer } from "../hooks/useMixer";
import MixerPanel from "../components/MixerPanel";
import LikeButton from "../components/LikeButton";

export default function TrackDetailPage({ trackId }) {
  const { engine, state } = useMixer();
  const [view, setView] = useState({ status: "loading", track: null, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    engine.stop();
    setView({ status: "loading", track: null, error: null });

    fetchTrack(trackId, ctrl.signal)
      .then((json) => {
        if (ctrl.signal.aborted) return; // page was left before the response was handled
        const track = json.data;
        setView({ status: "success", track, error: null });
        // stemId = channel key; keep the API order.
        engine.load(track.stems.map((s) => ({ id: s.stemId, name: s.name, url: s.audioUrl })));
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted) return;
        setView({
          status: "error",
          track: null,
          error: err.status === 404 ? "This track does not exist or is private." : err.message,
          notFound: err.status === 404,
        });
      });

    return () => ctrl.abort();
  }, [trackId, nonce, engine]);

  const { status, track, error, notFound } = view;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4">
      <a href="#/" className="text-sm text-indigo-600 hover:underline">← Back to tracks</a>

      {status === "loading" && (
        <div className="flex animate-pulse gap-4" aria-busy="true">
          <div className="h-40 w-40 rounded-xl bg-slate-200" />
          <div className="flex-1 space-y-3 pt-2">
            <div className="h-6 w-2/3 rounded bg-slate-200" />
            <div className="h-4 w-1/3 rounded bg-slate-200" />
          </div>
        </div>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">Could not load this track</p>
          <p className="mt-1 text-sm text-red-600">{error}</p>
          {!notFound && (
            <button onClick={() => setNonce((n) => n + 1)} className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700">
              Try again
            </button>
          )}
        </div>
      )}

      {status === "success" && (
        <>
          <header className="flex flex-col gap-4 sm:flex-row">
            <div className="h-40 w-40 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500">
              {track.coverImageUrl ? (
                <img src={track.coverImageUrl} alt={`Cover of ${track.title}`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-5xl text-white/80">♪</div>
              )}
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-slate-900">{track.title}</h1>
              <p className="flex items-center gap-2 text-sm text-slate-600">
                {track.artist?.avatarUrl ? (
                  <img src={track.artist.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-300 text-xs text-white">
                    {(track.artist?.username ?? "?")[0].toUpperCase()}
                  </span>
                )}
                {track.artist?.username ?? "Unknown author"}
              </p>
              <p className="text-sm text-slate-500">
                {track.genre} · {track.bpm} BPM · {track.key} · {track.stems.length} stems
                {!track.isPublic && " · Private"}
              </p>
              {track.tags.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {track.tags.map((t) => (
                    <li key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">#{t}</li>
                  ))}
                </ul>
              )}
              <LikeButton trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount} />
            </div>
          </header>

          {track.description && <p className="whitespace-pre-line text-slate-700">{track.description}</p>}

          <MixerPanel engine={engine} state={state} />
        </>
      )}
    </main>
  );
}
