import { useEffect, useState } from "react";
import CoverArt from "./CoverArt";
import { fetchTrack } from "../lib/api";
import { MIXER_DEMO_TRACK_ID } from "../lib/demoTrack";
import { formatTime } from "../lib/visual";
import { useChristmasSeason } from "../hooks/useChristmasSeason";
import { ChristmasMusicArt, HollySprig } from "./ChristmasDecor";

function FeaturedTrack() {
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
  const holiday = useChristmasSeason();
  function browse() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tracks = document.getElementById("tracks");
    document.getElementById("tracks-heading")?.focus({ preventScroll: true });
    tracks?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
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
