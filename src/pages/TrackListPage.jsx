import FollowingFeed from "../components/FollowingFeed";
import { useEffect, useMemo, useState } from "react";
import { useTracks } from "../hooks/useTracks";
import { useTrackSearch } from "../hooks/useTrackSearch";
import { useTrackFilterOptions } from "../hooks/useTrackFilterOptions";
import { EMPTY_TRACK_FILTERS, removeTrackFilterFields } from "../lib/trackFilters";
import TrackCard from "../components/TrackCard";
import NavigationIcon from "../components/NavigationIcon";
import { readCatalogView } from "../lib/navigation";
import "../catalog.css";

import Pagination from "../components/Pagination";
import FilterBar from "../components/FilterBar";

const LIMIT = 12;
const FILTER_KEYS = ["q", "genre", "key", "bpmMin", "bpmMax", "tag", "sort"];
const EMPTY = EMPTY_TRACK_FILTERS;

// Filters and page live in the query string (?q=â€¦&genre=â€¦&page=2) so a reload or a shared link keeps them.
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

function Skeleton({ view }) {
  return (
    <div className={"uCatalog-skeleton " + (view==="list"?"uCatalog-skeleton-list":"")} aria-busy="true" aria-label="Loading tracks">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="studio-skeleton overflow-hidden rounded-2xl border border-line bg-paper">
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

export default function TrackListPage() {
  const [view,setView]=useState(()=>readCatalogView());
  function changeView(next){setView(next);try{localStorage.setItem('stemforge.catalogView',next);}catch{/* Keep the current view usable without storage. */}}
  const initial = useMemo(readUrl, []);
  const { draft, setDraft, page, setPage, applied, bpm } = useTrackSearch(initial);
  const options = useTrackFilterOptions();
  const bpmError = Object.values(bpm.errors).join(" ");
  const filtersKey = JSON.stringify(applied);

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
  }, [status, pagination, page, setPage]);

  const activeCount = ["q", "genre", "key", "bpmMin", "bpmMax", "tag", "sort"].filter((k) => applied[k]).length;
  function clearAll() {
    setDraft(EMPTY);
    document.getElementById("track-search-title")?.focus();
  }
  const removeFilters = fields => setDraft(previous => removeTrackFilterFields(previous, fields));
  const loading = status === "loading";

  return (
    <div className="uCatalog" data-view={view}>
      <h1 className="mx-auto max-w-6xl px-4 pt-6 text-3xl font-bold">All tracks</h1>

      <div className="mx-auto max-w-6xl px-4 pb-16">
      {<FollowingFeed/>}
      <div className="browse-workspace space-y-3 pt-5 sm:pt-6">
        <label htmlFor="track-search-title" className="block text-sm font-semibold text-ink">Find a track</label>
        <div className="relative">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-graphite" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.500-3.500" />
          </svg>
          <input
            id="track-search-title"
            type="search"
            aria-label="Search tracks by title"
            placeholder="Search by title"
            maxLength={100}
            value={draft.q}
            onChange={(e) => setDraft({ ...draft, q: e.target.value })}
            className="min-h-14 w-full rounded-xl border border-line bg-white py-3.5 pl-12 pr-4 text-base text-ink placeholder:text-graphite/80 focus:border-ink"
          />
        </div>
        <FilterBar values={draft} onChange={setDraft} bpmError={bpmError} bpmErrors={bpm.errors} applied={applied} onRemove={removeFilters} onClear={clearAll} options={options} />
      </div>

      <section id="tracks" className="mt-6 scroll-mt-4 sm:mt-8" aria-live="polite">
        <div className="uCatalog-result-heading">
          <h2 id="tracks-heading" tabIndex={-1} className="text-xl font-semibold tracking-tight sm:text-2xl">All tracks</h2>
          {status === "success" && pagination && (
            <p className="tnum text-sm text-graphite">
              {pagination.total} {pagination.total === 1 ? "track" : "tracks"}
            </p>
          )}
          <div className="uCatalog-view-switch" role="group" aria-label="Track layout">{['list','grid'].map(layout=><button key={layout} type="button" aria-label={layout==='list'?'List view':'Grid view'} aria-pressed={view===layout} title={layout==='list'?'List view':'Grid view'} onClick={()=>changeView(layout)}><NavigationIcon name={layout}/></button>)}</div>
        </div>
        {loading && tracks.length > 0 && <div className="studio-loading-line" role="status" aria-label="Updating tracks" />}

        {loading && tracks.length === 0 && (
          <>
            <Skeleton view={view}/>
            {slow && (
              <p className="mt-4 text-center text-sm text-graphite">
                The server is waking up. This can take up to a minute.
              </p>
            )}
          </>
        )}

        {status === "error" && (
          <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
            <p className="font-bold text-drums">Couldnâ€™t load tracks</p>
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
            className={`studio-track-grid uCatalog-results ${loading ? "opacity-70" : ""}`}
          >
            {tracks.map((t) => (
              <TrackCard key={t._id} track={t} catalog />
            ))}
          </div>
        )}

        <Pagination page={page} totalPages={pagination?.totalPages} disabled={loading} onChange={goTo} />
      </section>
      </div>
    </div>
  );
}
