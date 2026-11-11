import { useEffect, useState } from "react";
import TrackCard from "../components/TrackCard";
import Pagination from "../components/Pagination";
import { useAuth } from "../auth/useAuth";
import { loginHref, registerHref } from "../auth/next";
import { useMyTracks } from "../hooks/useMyTracks";

const LIMIT = 12;
const goToPage = (p) => {
  window.location.hash = `#/my-tracks?page=${p}`;
  window.scrollTo({ top: 0 });
};

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy="true" aria-label="Loading your tracks">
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

const btn = "rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black";

function Heading({ count }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h1 className="caps text-lg">My tracks</h1>
      {count != null && (
        <p className="tnum text-sm text-graphite">
          {count} {count === 1 ? "track" : "tracks"}
        </p>
      )}
    </div>
  );
}

function Notice({ title, children }) {
  return (
    <div className="rounded-md border border-dashed border-graphite/40 p-10 text-center">
      <p className="font-bold">{title}</p>
      <div className="mt-1 text-sm text-graphite">{children}</div>
    </div>
  );
}

// Mounted only for a signed-in account (and re-mounted when the account changes).
function MyTrackList({ page }) {
  const { status, tracks, pagination, error, reload } = useMyTracks({ page, limit: LIMIT });
  const loading = status === "loading";
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return undefined;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [loading]);

  // An old link to a page past the end: go to the last page.
  const totalPages = pagination?.totalPages ?? 0;
  useEffect(() => {
    if (status === "success" && totalPages > 0 && page > totalPages) {
      window.location.replace(`#/my-tracks?page=${totalPages}`);
    }
  }, [status, totalPages, page]);

  return (
    <section aria-live="polite">
      <Heading count={status === "success" && pagination ? pagination.total : null} />

      {loading && tracks.length === 0 && (
        <>
          <Skeleton />
          {slow && <p className="mt-4 text-center text-sm text-graphite">The server is waking up. This can take up to a minute.</p>}
        </>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
          <p className="font-bold text-drums">Couldn’t load your tracks</p>
          <p className="mt-1 text-sm text-graphite">{error}</p>
          <button onClick={reload} className={`mt-4 ${btn}`}>
            Try again
          </button>
        </div>
      )}

      {status === "success" && tracks.length === 0 && totalPages === 0 && (
        <Notice title="No tracks yet">
          <p>Tracks you upload show up here, public and private.</p>
          <a href="#/" className={`mt-4 inline-block ${btn}`}>
            Browse Explore
          </a>
        </Notice>
      )}

      {tracks.length > 0 && status !== "error" && (
        <div className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 ${loading ? "opacity-50" : ""}`}>
          {tracks.map((t) => (
            <TrackCard key={t._id} track={t} showVisibility />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={pagination?.totalPages} disabled={loading} onChange={goToPage} />
    </section>
  );
}

export default function MyTracksPage({ page }) {
  const { status, error, retry } = useAuth();
  let body;
  if (status === "checking") {
    body = (
      <>
        <Heading />
        <Skeleton />
      </>
    );
  } else if (status === "guest") {
    body = (
      <>
        <Heading />
        <Notice title="Log in to see your tracks">
          <p>My tracks lists everything you uploaded, public and private. Log in or create an account to continue.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a href={loginHref()} className={btn}>
              Log in
            </a>
            <a href={registerHref()} className="rounded-sm border border-ink px-5 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper">
              Register
            </a>
          </div>
        </Notice>
      </>
    );
  } else if (status === "error") {
    body = (
      <>
        <Heading />
        <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
          <p className="font-bold text-drums">Couldn’t check your session</p>
          <p className="mt-1 text-sm text-graphite">{error}</p>
          <button onClick={retry} className={`mt-4 ${btn}`}>
            Try again
          </button>
        </div>
      </>
    );
  } else {
    body = <MyTrackList page={page} />;
  }
  return <div className="mx-auto max-w-6xl px-4 py-10">{body}</div>;
}
