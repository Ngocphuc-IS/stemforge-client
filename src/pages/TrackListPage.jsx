import { useEffect, useState } from "react";
import { useTracks } from "../hooks/useTracks";
import TrackCard from "../components/TrackCard";
import Pagination from "../components/Pagination";

const LIMIT = 12;

function readPage() {
  const p = Number(new URLSearchParams(window.location.search).get("page"));
  return Number.isInteger(p) && p >= 1 ? p : 1;
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="aspect-square bg-slate-200" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TrackListPage({ onSelectTrack }) {
  const [page, setPage] = useState(readPage);
  const { status, tracks, pagination, error, reload } = useTracks({ page, limit: LIMIT });
  const [slow, setSlow] = useState(false);

  // Render free tier can take ~50s to wake up: tell the user instead of looking frozen.
  useEffect(() => {
    if (status !== "loading") return setSlow(false);
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, [status]);

  function goTo(p) {
    setPage(p);
    window.history.replaceState(null, "", p === 1 ? window.location.pathname : `?page=${p}`);
    window.scrollTo({ top: 0 });
  }

  // Page beyond the end (e.g. old URL): fall back to the last page.
  useEffect(() => {
    if (status === "success" && pagination && pagination.totalPages > 0 && page > pagination.totalPages) {
      goTo(pagination.totalPages);
    }
  }, [status, pagination, page]);

  const loading = status === "loading";

  return (
    <main className="mx-auto max-w-6xl p-4">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Tracks</h1>

      {loading && tracks.length === 0 && (
        <>
          <Skeleton />
          {slow && <p className="mt-4 text-center text-sm text-slate-500">The server is waking up, this can take up to a minute…</p>}
        </>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">Could not load tracks</p>
          <p className="mt-1 text-sm text-red-600">{error}</p>
          <button onClick={reload} className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700">
            Try again
          </button>
        </div>
      )}

      {status === "success" && tracks.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No tracks yet. Be the first to upload one!
        </div>
      )}

      {tracks.length > 0 && status !== "error" && (
        <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 ${loading ? "opacity-50" : ""}`}>
          {tracks.map((t) => (
            <TrackCard key={t._id} track={t} onSelect={onSelectTrack} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={pagination?.totalPages} disabled={loading} onChange={goTo} />
    </main>
  );
}
