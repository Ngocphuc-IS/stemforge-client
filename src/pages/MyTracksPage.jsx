import { readCatalogView } from "../lib/navigation";
import NavigationIcon from "../components/NavigationIcon";
import "../catalog.css";
import MixFeedback from "../components/MixFeedback";
import { useEffect, useRef, useState } from "react";
import TrackCard from "../components/TrackCard";
import EditTrackDialog from "../components/EditTrackDialog";
import DeleteTrackDialog from "../components/DeleteTrackDialog";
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
    <div className="studio-track-grid uCatalog-results" aria-busy="true" aria-label="Loading your tracks">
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
const small = "min-h-10 flex-1 rounded-sm border px-3 py-2 text-sm font-medium";

function Heading({ count }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h1 className="text-3xl font-bold">My tracks</h1>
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
  const [dialog, setDialog] = useState(null); // { kind: "edit" | "delete", track, page }
  const [notice, setNotice] = useState("");

  // What is on screen RIGHT NOW. A dialog callback can run long after it was created (the answer of a slow
  // request), so it reads this instead of the page and total it saw when the button was clicked.
  const live = useRef({ page, total: 0 });
  useEffect(() => {
    live.current = { page, total: pagination?.total ?? tracks.length };
  });

  const open = (kind, track) => {
    setNotice("");
    setDialog({ kind, track, page }); // `page` = the page this dialog was opened on
  };
  // Saved: close, say so, and ask the server for the truth.
  const edited = () => {
    setDialog(null);
    setNotice("Track updated.");
    reload();
  };
  // Gone (already deleted elsewhere): close and refresh without a success message.
  const vanished = () => {
    setDialog(null);
    setNotice("That track no longer exists.");
    reload();
  };
  // Deleted. `openedOn` is the page the Delete was started on. Moving to an earlier page is only right while
  // the person is still on that page and it no longer exists. If they went elsewhere meanwhile (Back, a page
  // link), the old answer must not move them: it only refreshes whatever page they are on.
  const deleted = ({ alreadyGone }, openedOn) => {
    const now = live.current;
    const left = Math.max(0, now.total - (alreadyGone ? 0 : 1));
    const lastPage = Math.max(1, Math.ceil(left / LIMIT));
    setDialog(null);
    setNotice(alreadyGone ? "That track was already deleted." : "Track deleted.");
    if (now.page === openedOn && now.page > lastPage) goToPage(lastPage);
    else reload();
  };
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
    <>
    <section aria-live="polite">
      <Heading count={status === "success" && pagination ? pagination.total : null} />

      <MixFeedback feedback={notice ? { message: notice } : null} onDismiss={() => setNotice("")}/>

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
          <p>Your uploaded tracks appear here.</p>
          <a href="#/" className={`mt-4 inline-block ${btn}`}>
            Browse Explore
          </a>
        </Notice>
      )}

      {tracks.length > 0 && status !== "error" && (
        <div className={`studio-track-grid uCatalog-results transition-opacity ${loading ? "opacity-50" : ""}`}>
          {tracks.map((t) => (
            <div key={t._id} className="my-track-item flex flex-col gap-2">
              <TrackCard track={t} catalog showVisibility onEdit={()=>open("edit",t)} onDelete={()=>open("delete",t)} />
              <div className="my-track-actions flex gap-2">
                <button type="button" onClick={() => open("edit", t)} aria-label={`Edit ${t.title}`} className={`${small} border-ink text-ink hover:bg-ink hover:text-paper`}>
                  Edit
                </button>
                <button type="button" onClick={() => open("delete", t)} aria-label={`Delete ${t.title}`} className={`${small} border-drums text-drums hover:bg-drums hover:text-white`}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={pagination?.totalPages} disabled={loading} onChange={goToPage} />
    </section>
    {/* Outside the live region: a dialog is announced by the browser itself. */}
    {dialog?.kind === "edit" && <EditTrackDialog track={dialog.track} onClose={() => setDialog(null)} onSaved={edited} onGone={vanished} />}
    {dialog?.kind === "delete" && <DeleteTrackDialog track={dialog.track} onClose={() => setDialog(null)} onDeleted={(result) => deleted(result, dialog.page)} />}
    </>
  );
}

export default function MyTracksPage({ page }) {
  const [view,setView]=useState(()=>readCatalogView());
  function chooseView(value){setView(value);try{localStorage.setItem("stemforge.catalogView",value);}catch{/* In-memory preference remains usable. */}}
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
          <p>Your public and private tracks, in one place.</p>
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
  return <div className="uCatalog" data-view={view}><div className="mx-auto max-w-6xl px-4 py-10">
    <div className="uCatalog-view-switch mb-4 w-fit" role="group" aria-label="My Tracks view">{["list","grid"].map(value=><button key={value} type="button" aria-label={value==='list'?'List view':'Grid view'} aria-pressed={view===value} onClick={()=>chooseView(value)}><NavigationIcon name={value==='list'?'list':'grid'}/></button>)}</div>{body}</div></div>;
}
