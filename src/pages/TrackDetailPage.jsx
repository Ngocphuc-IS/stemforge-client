import { useEffect, useState } from "react";
import { fetchTrack } from "../lib/api";
import { useMixer } from "../hooks/useMixer";
import MixerPanel from "../components/MixerPanel";
import LikeButton from "../components/LikeButton";
import CoverArt from "../components/CoverArt";

function Chip({ children }) {
  return <span className="rounded-sm border border-line px-2.5 py-1 text-xs tracking-wide text-ink">{children}</span>;
}

function BackLink() {
  return (
    <a href="#/" className="inline-flex items-center gap-1.5 py-4 text-sm font-medium text-graphite hover:text-ink">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m15 18-6-6 6-6" />
      </svg>
      Back to Explore
    </a>
  );
}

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
          error: err.status === 404 ? "This track doesn’t exist, or it is private." : err.message,
          notFound: err.status === 404,
        });
      });

    return () => ctrl.abort();
  }, [trackId, nonce, engine]);

  const { status, track, error, notFound } = view;

  return (
    <div>
      <BackLink />

      {status === "loading" && (
        <div className="flex animate-pulse flex-col gap-4 sm:flex-row" aria-busy="true" aria-label="Loading track">
          <div className="aspect-square w-40 shrink-0 rounded-md bg-paper sm:w-52" />
          <div className="flex-1 space-y-3 pt-2">
            <div className="h-8 w-2/3 rounded bg-paper" />
            <div className="h-4 w-1/3 rounded bg-paper" />
            <div className="h-4 w-1/2 rounded bg-paper" />
          </div>
        </div>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
          <p className="font-bold text-drums">Couldn’t open this track</p>
          <p className="mt-1 text-sm text-graphite">{error}</p>
          <div className="mt-4 flex justify-center gap-3">
            {!notFound && (
              <button onClick={() => setNonce((n) => n + 1)} className="rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black">
                Try again
              </button>
            )}
            <a href="#/" className="rounded-sm border border-ink px-5 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper">
              Back to Explore
            </a>
          </div>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-8">
          <header className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <CoverArt track={track} className="aspect-square w-40 shrink-0 rounded-sm sm:w-52" />
            <div className="min-w-0 space-y-3">
              <h1 className="caps text-2xl leading-tight md:text-4xl">{track.title}</h1>

              <p className="flex items-center gap-2 text-graphite">
                {track.artist?.avatarUrl ? (
                  <img src={track.artist.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-graphite text-xs font-bold text-paper">
                    {(track.artist?.username ?? "?")[0].toUpperCase()}
                  </span>
                )}
                <span className="font-medium text-ink">{track.artist?.username ?? "Unknown author"}</span>
              </p>

              <div className="flex flex-wrap gap-2">
                <Chip>{track.genre}</Chip>
                <Chip>{track.bpm} BPM</Chip>
                <Chip>Key {track.key}</Chip>
                <Chip>{track.stems.length} {track.stems.length === 1 ? "stem" : "stems"}</Chip>
                {!track.isPublic && <Chip>Private</Chip>}
              </div>

              {track.tags.length > 0 && (
                <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                  {track.tags.map((t) => (
                    <li key={t}>
                      <a href={`?tag=${encodeURIComponent(t)}#/`} className="text-bass hover:underline">
                        #{t}
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <LikeButton trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount} />
            </div>
          </header>

          {track.description && <p className="max-w-prose whitespace-pre-line text-graphite">{track.description}</p>}

          <MixerPanel engine={engine} state={state} />
        </div>
      )}
    </div>
  );
}
