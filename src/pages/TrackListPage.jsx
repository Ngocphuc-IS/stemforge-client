import { useEffect, useMemo, useRef, useState } from "react";
import { useTracks } from "../hooks/useTracks";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import TrackCard from "../components/TrackCard";
import CoverArt from "../components/CoverArt";
import Pagination from "../components/Pagination";
import FilterBar from "../components/FilterBar";
import { STEM_COLORS, formatTime } from "../lib/visual";
import { fetchTrack } from "../lib/api";
import { MIXER_DEMO_TRACK_ID } from "../lib/demoTrack";

const LIMIT = 12;
const FILTER_KEYS = ["q", "genre", "key", "bpmMin", "bpmMax", "tag", "sort"];
const EMPTY = { q: "", genre: "", key: "", bpmMin: "", bpmMax: "", tag: "", sort: "" };

// Filters and page live in the query string (?q=…&genre=…&page=2) so a reload or a shared link keeps them.
function readUrl() {
  const sp = new URLSearchParams(window.location.search);
  const filters = { ...EMPTY };
  for (const k of FILTER_KEYS) filters[k] = sp.get(k) ?? "";
  if (filters.sort !== "mostLiked") filters.sort = ""; // only newest | mostLiked exist
  const p = Number(sp.get("page"));
  return { filters, page: Number.isInteger(p) && p >= 1 ? p : 1 };
}

function writeUrl(filters, page) {
  const sp = new URLSearchParams();
  for (const k of FILTER_KEYS) if (filters[k]) sp.set(k, filters[k]);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
}

const positive = (v) => (Number(v) > 0 ? String(v) : "");

// Overlapping diamonds: two colour blocks, one "cover" drawn with the four stem bars, one small waveform.
// The bars are the one load animation on the page.
function HeroArt() {
  const diamond = (cx, cy, r) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  const bars = [
    { y: 128, w: 120 },
    { y: 152, w: 78 },
    { y: 176, w: 106 },
    { y: 200, w: 54 },
  ];
  const wave = [10, 22, 14, 30, 18, 36, 12, 26, 16, 32, 10, 20];
  return (
    <svg viewBox="0 0 420 440" preserveAspectRatio="xMinYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <clipPath id="hero-c">
          <polygon points={diamond(205, 190, 128)} />
        </clipPath>
        <clipPath id="hero-d">
          <polygon points={diamond(262, 362, 92)} />
        </clipPath>
      </defs>
      <polygon points={diamond(50, 100, 170)} fill="#1f3345" />
      <polygon points={diamond(40, 310, 150)} fill="#a2672b" stroke="#faf9f6" strokeWidth="8" />
      <g clipPath="url(#hero-c)">
        <polygon points={diamond(205, 190, 128)} fill="#1f3345" />
        {bars.map((b, i) => (
          <rect
            key={i}
            className="bar-in"
            style={{ animationDelay: `${i * 110}ms` }}
            x="138"
            y={b.y}
            width={b.w}
            height="14"
            rx="7"
            fill={STEM_COLORS[i]}
          />
        ))}
      </g>
      <polygon points={diamond(205, 190, 128)} fill="none" stroke="#faf9f6" strokeWidth="8" />
      <g clipPath="url(#hero-d)">
        <polygon points={diamond(262, 362, 92)} fill="#faf9f6" />
        {wave.map((h, i) => (
          <rect key={i} x={196 + i * 11} y={362 - h} width="5" height={h * 2} rx="2.5" fill="#1f3345" opacity={i < 5 ? 1 : 0.35} />
        ))}
      </g>
      <polygon points={diamond(262, 362, 92)} fill="none" stroke="#faf9f6" strokeWidth="8" />
    </svg>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy="true" aria-label="Loading tracks">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-md border border-line bg-paper">
          <div className="aspect-square bg-chalk" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-3/4 rounded bg-chalk" />
            <div className="h-3 w-1/2 rounded bg-chalk" />
          </div>
        </div>
      ))}
    </div>
  );
}

function FeaturedTrack() {
  const [track, setTrack] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    fetchTrack(MIXER_DEMO_TRACK_ID, request.signal)
      .then(({ data }) => {
        if (!request.signal.aborted && data.isPublic) setTrack(data);
      })
      .catch(() => {
        // Explore stays usable when the featured Track cannot be opened.
      });
    return () => request.abort();
  }, []);

  if (!track) return null;
  const count = track.stems.length;
  const duration = Math.max(...track.stems.map((stem) => stem.duration));

  return (
    <a
      href={`#/tracks/${track._id}`}
      className="group mt-6 block max-w-md rounded-sm border border-line bg-paper p-4 hover:border-ink"
    >
      <div className="flex items-center gap-3">
        <CoverArt track={track} className="h-14 w-14 shrink-0 rounded-sm" />
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-graphite">Featured track</span>
          <span className="mt-1 block text-base font-semibold text-ink wrap-anywhere">{track.title}</span>
          <span className="mt-1 block text-sm text-graphite">
            {count} {count === 1 ? "stem" : "stems"} &middot; {formatTime(duration)} &middot; No sign-in required
          </span>
        </div>
      </div>
      <span className="mt-3 inline-block rounded-sm bg-ink px-4 py-2 text-sm font-semibold text-paper group-hover:bg-black">
        Try the mixer
      </span>
    </a>
  );
}

export default function TrackListPage() {
  const initial = useMemo(readUrl, []);
  const [draft, setDraft] = useState(initial.filters);
  const [page, setPage] = useState(initial.page);

  // Inputs update `draft` at once; the request follows 350 ms after the user stops typing.
  const debounced = useDebouncedValue(draft, 350);

  const bpmMin = positive(debounced.bpmMin);
  const bpmMax = positive(debounced.bpmMax);
  const bpmInvalid = Boolean(bpmMin && bpmMax && Number(bpmMin) > Number(bpmMax));
  const bpmError = bpmInvalid
    ? "BPM from must not be higher than BPM to. The list still uses the last valid range."
    : "";

  // Only a valid range is applied. While the typed range is wrong, keep the last valid one
  // (same request, same URL) and just show the error.
  const lastValidBpm = useRef(
    positive(initial.filters.bpmMin) && positive(initial.filters.bpmMax) &&
      Number(initial.filters.bpmMin) > Number(initial.filters.bpmMax)
      ? { bpmMin: "", bpmMax: "" }
      : { bpmMin: positive(initial.filters.bpmMin), bpmMax: positive(initial.filters.bpmMax) },
  );
  const appliedBpm = bpmInvalid ? lastValidBpm.current : { bpmMin, bpmMax };
  useEffect(() => {
    if (!bpmInvalid) lastValidBpm.current = { bpmMin, bpmMax };
  }, [bpmInvalid, bpmMin, bpmMax]);

  const applied = { ...debounced, ...appliedBpm };

  // Any change of filters goes back to page 1.
  const filtersKey = JSON.stringify(applied);
  const lastKey = useRef(filtersKey);
  useEffect(() => {
    if (lastKey.current !== filtersKey) {
      lastKey.current = filtersKey;
      setPage(1);
    }
  }, [filtersKey]);

  useEffect(() => {
    writeUrl(applied, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, page]);

  const { status, tracks, pagination, error, reload } = useTracks({ page, limit: LIMIT, ...applied });

  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (status !== "loading") return setSlow(false);
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, [status]);

  function goTo(p) {
    setPage(p);
    window.scrollTo({ top: 0 });
  }

  // Page beyond the end (old link): fall back to the last page.
  useEffect(() => {
    if (status === "success" && pagination && pagination.totalPages > 0 && page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [status, pagination, page]);

  const activeCount = ["q", "genre", "key", "bpmMin", "bpmMax", "tag", "sort"].filter((k) => applied[k]).length;
  const clearAll = () => setDraft(EMPTY);
  const loading = status === "loading";

  return (
    <div>
      <section className="grid overflow-hidden bg-stone md:min-h-[26rem] md:grid-cols-[26rem_1fr]">
        <div className="h-52 md:h-auto">
          <HeroArt />
        </div>
        <div className="flex flex-col justify-center px-6 py-10 md:px-16 lg:px-24">
          <h1 className="caps max-w-xl text-3xl leading-tight md:text-5xl md:leading-[1.15]">
            Every track, taken apart
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-graphite">
            StemForge shares music as separate stems. Open a track, solo the vocals, mute the drums, and hear how each part fits.
          </p>
          <FeaturedTrack />
          <button
            onClick={() => document.getElementById("tracks")?.scrollIntoView({ behavior: "smooth" })}
            className="mt-4 w-fit border border-ink bg-white px-5 py-2.5 text-xs tracking-[0.15em] text-ink uppercase hover:bg-ink hover:text-paper"
          >
            Browse tracks
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="space-y-3 pt-10">
        <div className="relative">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-graphite" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.500-3.500" />
          </svg>
          <input
            type="search"
            aria-label="Search tracks by title"
            placeholder="Search by title"
            value={draft.q}
            onChange={(e) => setDraft({ ...draft, q: e.target.value })}
            className="w-full rounded-sm border border-line bg-white py-3.5 pl-12 pr-4 text-sm text-ink placeholder:text-graphite/70 focus:border-ink"
          />
        </div>
        <FilterBar values={draft} onChange={setDraft} bpmError={bpmError} activeCount={activeCount} onClear={clearAll} />
      </div>

      <section id="tracks" className="mt-12 scroll-mt-4" aria-live="polite">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="caps text-lg">All tracks</h2>
          {status === "success" && pagination && (
            <p className="tnum text-sm text-graphite">
              {pagination.total} {pagination.total === 1 ? "track" : "tracks"}
            </p>
          )}
        </div>

        {loading && tracks.length === 0 && (
          <>
            <Skeleton />
            {slow && (
              <p className="mt-4 text-center text-sm text-graphite">
                The server is waking up. This can take up to a minute.
              </p>
            )}
          </>
        )}

        {status === "error" && (
          <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
            <p className="font-bold text-drums">Couldn’t load tracks</p>
            <p className="mt-1 text-sm text-graphite">{error}</p>
            <button onClick={reload} className="mt-4 rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black">
              Try again
            </button>
          </div>
        )}

        {status === "success" && tracks.length === 0 && (
          <div className="rounded-md border border-dashed border-graphite/40 p-10 text-center">
            {activeCount > 0 ? (
              <>
                <p className="font-bold">No tracks match these filters</p>
                <p className="mt-1 text-sm text-graphite">Try a wider BPM range, or clear the filters.</p>
                <button onClick={clearAll} className="mt-4 rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black">
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p className="font-bold">No tracks yet</p>
                <p className="mt-1 text-sm text-graphite">Public tracks will show up here as soon as they are shared.</p>
              </>
            )}
          </div>
        )}

        {tracks.length > 0 && status !== "error" && (
          <div
            className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 ${loading ? "opacity-50" : ""}`}
          >
            {tracks.map((t) => (
              <TrackCard key={t._id} track={t} />
            ))}
          </div>
        )}

        <Pagination page={page} totalPages={pagination?.totalPages} disabled={loading} onChange={goTo} />
      </section>
      </div>
    </div>
  );
}
