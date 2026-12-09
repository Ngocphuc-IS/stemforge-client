import { useEffect, useState } from "react";
import CoverArt from "./CoverArt";
import { fetchTrack } from "../lib/api";
import { MIXER_DEMO_TRACK_ID } from "../lib/demoTrack";
import { formatTime } from "../lib/visual";
import { useAppearance } from "../hooks/useChristmasSeason";
import { ChristmasMusicArt, HollySprig } from "./ChristmasDecor";

function FeaturedTrack({ studio = false }) {
  const [view, setView] = useState({ status: "loading", track: null });
  useEffect(() => {
    const request = new AbortController();
    fetchTrack(MIXER_DEMO_TRACK_ID, request.signal).then(({ data }) => {
      if (!request.signal.aborted) setView({ status: "done", track: data.isPublic ? data : null });
    }).catch(() => {
      if (!request.signal.aborted) setView({ status: "done", track: null });
    });
    return () => request.abort();
  }, []);

  if (view.status === "loading") return (
    <div aria-busy="true" aria-label="Loading featured track" className="h-24 rounded-md border border-line bg-paper/60 motion-safe:animate-pulse" />
  );
  const track = view.track;
  if (!track) return null;
  const count = track.stems.length;
  const duration = Math.max(...track.stems.map(stem => stem.duration));
  if (studio) return (
    <a href={`#/tracks/${track._id}`} className="night-featured-track group">
      <CoverArt track={track} className="night-featured-cover" />
      <div className="night-featured-copy">
        <p className="night-kicker">Featured track</p>
        <h2 className="wrap-anywhere">{track.title}</h2>
        <p className="night-featured-author">by {track.artist?.username ?? "Unknown author"}</p>
        <span className="night-mixer-cta"><svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M5 3v10l8-5Z" /></svg>Try the mixer</span>
        <p className="night-featured-meta">{count} {count === 1 ? "stem" : "stems"} · {formatTime(duration)}</p>
      </div>
      <svg className="night-hero-wave" aria-hidden="true" viewBox="0 0 240 90" fill="none">
        {Array.from({ length: 48 }, (_, i) => {
          const height = 8 + Math.sin(i * .62) ** 2 * (22 + Math.sin(i * .17) ** 2 * 48);
          return <path key={i} d={`M${i * 5 + 2} ${45 - height / 2}v${height}`} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />;
        })}
      </svg>
    </a>
  );
  return (
    <a href={`#/tracks/${track._id}`} className="featured-track-card group flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-paper p-3 transition-colors hover:border-ink sm:gap-4 sm:p-4">
      <CoverArt track={track} className="h-12 w-12 shrink-0 rounded-sm sm:h-16 sm:w-16" />
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium text-graphite sm:text-xs">Featured track</span>
        <span className="mt-0.5 line-clamp-2 text-sm font-semibold text-ink wrap-anywhere sm:text-base">{track.title}</span>
        <span className="mt-1 block text-xs text-graphite">{count} {count === 1 ? "stem" : "stems"} &middot; {formatTime(duration)}</span>
      </div>
      <span className="featured-mixer-button flex min-h-11 w-20 shrink-0 items-center justify-center rounded-xl bg-ink px-2 py-2.5 text-center text-xs font-semibold text-paper group-hover:bg-black sm:w-auto sm:px-4">Try the mixer</span>
    </a>
  );
}

export default function ExploreHero() {
  const appearance = useAppearance();
  const holiday = appearance === "christmas";
  function browse() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tracks = document.getElementById("tracks");
    document.getElementById("tracks-heading")?.focus({ preventScroll: true });
    tracks?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
  if (appearance === "studio") return (
    <section aria-label="Explore StemForge" className="night-hero">
      <div className="night-hero-inner">
        <div className="night-hero-heading"><h1>Explore</h1><button type="button" onClick={browse}>Browse tracks <span aria-hidden="true">↓</span></button></div>
        <FeaturedTrack studio />
      </div>
    </section>
  );
  if (holiday) return (
    <section aria-label="Explore StemForge" className="christmas-hero">
      <div className="christmas-hero-inner">
        <div className="christmas-hero-copy">
          <p className="christmas-eyebrow"><span aria-hidden="true">✦</span> StemForge · Christmas sessions</p>
          <h1 className="christmas-title">Unwrap a<br /><em>new mix.</em></h1>
          <p className="christmas-description">Find a track. Unwrap its stems. Make it yours.</p>
          <button type="button" onClick={browse} className="christmas-browse">Browse tracks <span aria-hidden="true">↗</span></button>
        </div>
        <div className="christmas-hero-scene">
          <ChristmasMusicArt />
          <FeaturedTrack />
        </div>
        <HollySprig className="christmas-hero-holly" />
      </div>
    </section>
  );
  return (
    <section aria-label="Explore StemForge" className="studio-hero relative overflow-hidden border-b border-line">
      <div className="mx-auto grid max-w-6xl gap-3 px-4 py-4 sm:gap-8 sm:py-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-10">
        <div>
          <p className="studio-eyebrow">The open stem library</p>
          <h1 className="mt-3 max-w-xl text-3xl leading-[1.12] font-semibold tracking-[-0.045em] text-balance sm:text-4xl lg:text-5xl">Every track, <span className="studio-title-accent">taken apart</span></h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-graphite">Explore stems. <span className="hidden sm:inline">Solo a part. </span>Make it yours.</p>
          <button type="button" onClick={browse} className="studio-browse mt-5 inline-flex min-h-11 items-center gap-5 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-paper hover:bg-black">
            Browse tracks <span aria-hidden="true">↓</span>
          </button>
        </div>
        <div className="studio-featured">
          <div aria-hidden="true" className="studio-signal">
            {[24, 44, 32, 68, 92, 48, 78, 100, 60, 86, 44, 72, 36, 60, 28, 44].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}
          </div>
          <FeaturedTrack />
        </div>
      </div>
    </section>
  );
}
