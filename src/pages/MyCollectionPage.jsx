import { useCallback, useEffect, useRef, useState } from "react";
import TrackCard from "../components/TrackCard";
import Pagination from "../components/Pagination";
import { useAuth } from "../auth/useAuth";
import { loginHref, registerHref } from "../auth/next";
import { useMyCollection } from "../hooks/useMyCollection";

const LIMIT = 12;
const goToPage = (p) => {
  window.location.hash = `#/my-collection?page=${p}`;
  window.scrollTo({ top: 0 });
};

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy="true" aria-label="Loading your collection">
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

const btn = "rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black";

function Heading({ count }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h1 className="caps text-lg">My collection</h1>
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

// Mounted only for a signed-in account, and re-mounted when the account changes (App keys it by epoch),
// so nothing of one account's collection can be shown to the next one.
function CollectionList({ page }) {
  const { status, tracks, pagination, answered, error, reload } = useMyCollection({ page, limit: LIMIT });
  const loading = status === "loading";
  const [slow, setSlow] = useState(false);

  // Is this list still on screen for this account? (An account change or leaving the page unmounts it.)
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // A Like/Unlike request finished OK after its card was already gone (the person moved to another page):
  // the server changed, so the list they are looking at NOW must be fetched again. It only refreshes, it never
  // navigates with the page the request started on, and it does nothing for a list that is no longer mounted
  // (another account, Sign out), so an old answer cannot touch a new session.
  const refreshAfterGone = useCallback(
    (_data, gone) => {
      if (gone && mounted.current) reload();
    },
    [reload],
  );

  useEffect(() => {
    if (!loading) return undefined;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [loading]);

  // A page past the end (an old link, or Unlike emptied the last page): go to the last page that still exists.
  // Only the answer to the CURRENT request counts (`answered`), so a late answer for an older page or an older
  // reload can never move a newer selection.
  const totalPages = pagination?.totalPages ?? 0;
  useEffect(() => {
    if (status === "success" && answered && page > 1 && tracks.length === 0) {
      window.location.replace(`#/my-collection?page=${Math.max(1, totalPages)}`);
    }
  }, [status, answered, page, tracks.length, totalPages]);

  const empty = status === "success" && tracks.length === 0 && page === 1;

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
          <p className="font-bold text-drums">Couldn’t load your collection</p>
          <p className="mt-1 text-sm text-graphite">{error}</p>
          <button onClick={reload} className={`mt-4 ${btn}`}>
            Try again
          </button>
        </div>
      )}

      {empty && (
        <Notice title="Your collection is empty">
          <p>Tracks you like show up here. Open a track on Explore and press the heart to save it.</p>
          <a href="#/" className={`mt-4 inline-block ${btn}`}>
            Browse Explore
          </a>
        </Notice>
      )}

      {tracks.length > 0 && status !== "error" && (
        <div className={`studio-track-grid grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 ${loading ? "opacity-50" : ""}`}>
          {tracks.map((t) => (
            // After a Like or Unlike the server decides what the list holds: ask it again.
            <TrackCard key={t._id} track={t} onLikeSettled={reload} onLikeSuccess={refreshAfterGone} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={pagination?.totalPages} disabled={loading} onChange={goToPage} />
    </section>
  );
}

export default function MyCollectionPage({ page }) {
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
        <Notice title="Log in to see your collection">
          <p>My collection lists the tracks you liked. Log in or create an account to continue.</p>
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
    body = <CollectionList page={page} />;
  }
  return <div className="mx-auto max-w-6xl px-4 py-10">{body}</div>;
}
