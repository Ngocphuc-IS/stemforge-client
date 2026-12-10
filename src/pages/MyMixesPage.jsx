import { publicName } from "../lib/publicName";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { loginHref } from "../auth/next";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { fetchSavedMixes, updateSavedMix, deleteSavedMix } from "../lib/savedMixApi";
import CoverArt from "../components/CoverArt";
import { formatTime } from "../lib/visual";
import Pagination from "../components/Pagination";
import Modal from "../components/Modal";
import TextField from "../components/TextField";

const button = "min-h-10 rounded-lg border border-line px-4 py-2 text-sm font-semibold disabled:opacity-40";
function ManageMix({ mix, kind, onClose, onDone }) {
  const [title, setTitle] = useState(mix.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const begin = useOwnerRequest();
  const locked = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (locked.current) return;
    if (kind === "rename" && (!title.trim() || title.trim().length > 100)) { setError("Enter a name with 1-100 characters."); return; }
    locked.current = true; setBusy(true); setError("");
    const request = begin();
    try {
      if (kind === "delete") await deleteSavedMix(mix._id, mix.revision, request.signal);
      else await updateSavedMix(mix._id, { title: title.trim(), revision: mix.revision }, request.signal);
      if (!request.stale()) onDone();
    } catch (error) {
      if (request.stale() || error.name === "AbortError") return;
      if (error.status === 404 || (error.status >= 200 && error.status < 300)) { onDone(); return; }
      setError(error.status === 409 ? "This mix changed in another tab. Close and refresh before trying again." :
        "Could not confirm the change. Close and refresh My mixes before retrying.");
    } finally { locked.current = false; if (!request.stale()) setBusy(false); }
  }
  return <Modal title={kind === "delete" ? "Delete saved mix?" : "Rename saved mix"} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      {kind === "rename" ? <TextField label="Mix name" value={title} onChange={event => setTitle(event.target.value)} required maxLength={100} disabled={busy} /> :
        <p>Delete “{mix.title}”? The original Track and audio files will stay unchanged.</p>}
      {error && <p role="alert" className="text-sm text-drums">{error}</p>}
      <div className="flex gap-3"><button className={button} disabled={busy}>{busy ? "Working..." : kind === "delete" ? "Delete mix" : "Save name"}</button>
        <button type="button" className={button} onClick={onClose}>Close</button></div>
    </form>
  </Modal>;
}
function MixList({ page }) {
  const [result, setResult] = useState(null);
  const [nonce, setNonce] = useState(0);
  const [dialog, setDialog] = useState(null);
  const key = page + ":" + nonce;
  const begin = useOwnerRequest();
  useEffect(() => {
    const request = begin();
    let obsolete = false;
    fetchSavedMixes(page, request.signal).then(json => {
      if (!obsolete && !request.stale()) setResult({ key, ...json });
    }).catch(error => {
      if (!obsolete && !request.stale() && error.name !== "AbortError") setResult({ key, error: error.message });
    });
    return () => { obsolete = true; };
  }, [key, page, begin]);
  const current = result?.key === key ? result : null;
  const lastPage = Math.max(1, current?.pagination?.totalPages ?? 1);
  useEffect(() => {
    if (current?.pagination && page > lastPage) window.location.replace("#/my-mixes?page=" + lastPage);
  }, [current, page, lastPage]);
  const reload = () => setNonce(value => value + 1);
  return <section className="py-6">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">My mixes</h1><p className="mt-1 text-sm text-graphite">Your private mixer settings, saved to your account.</p></div>
      <button className={button} onClick={reload}>Refresh</button>
    </div>
    {!current && <p role="status" className="studio-skeleton rounded-xl p-8">Loading your mixes...</p>}
    {current?.error && <div role="alert" className="rounded-xl border border-line p-6"><p>{current.error}</p><button className={button + " mt-3"} onClick={reload}>Try again</button></div>}
    {current?.data?.length === 0 && <div className="rounded-xl border border-dashed border-line p-8 text-center">
      <h2 className="font-semibold">No saved mixes yet</h2><p className="mt-2 text-sm text-graphite">Open a Track, adjust its stems and choose Save mix.</p>
      <a href="#/explore" className={button + " mt-4 inline-flex"}>Explore tracks</a>
    </div>}
    {current?.data && <p className="mb-4 text-sm text-graphite">{current.pagination.total} saved mixes · Private</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {current?.data?.map(mix => <article key={mix._id} className="min-w-0 rounded-2xl border border-line bg-paper p-5 shadow-sm">
        <div className="mix-card-identity"><CoverArt track={{ _id: mix.trackId, title: mix.source.available ? mix.source.title : mix.title, coverImageUrl: mix.source.available ? mix.source.coverImageUrl : null }} className="mix-card-cover" /><div className="min-w-0"><h2 className="break-words text-lg font-bold">{mix.title}</h2><time className="text-xs text-graphite" dateTime={mix.updatedAt}>{Number.isNaN(Date.parse(mix.updatedAt)) ? "Saved mix" : "Updated " + new Date(mix.updatedAt).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}</time></div></div>
        <p className="mt-2 truncate text-sm text-graphite">{mix.source.available ? mix.source.title : "Source unavailable"}</p>
        <p className="mt-1 text-xs text-graphite">{mix.source.available ? publicName(mix.source.artist) :
          mix.source.reason === "STEMS_CHANGED" ? "The source stems changed." : "The source was removed or is no longer accessible."}</p>
        <div className="mix-card-settings"><span>{mix.snapshot.stems.length} stems</span><span>Master {Math.round(mix.snapshot.masterVolume * 100)}%</span>{mix.snapshot.loop.enabled && <span>Loop {formatTime(mix.snapshot.loop.start)} - {formatTime(mix.snapshot.loop.end)}</span>}</div>
        <div className="mt-4 flex flex-wrap gap-2">
          {mix.source.available && <a className={button} href={"#/tracks/" + mix.trackId + "?savedMix=" + mix._id}>Open mix</a>}
          <button className={button} onClick={() => setDialog({ mix, kind: "rename" })}>Rename</button>
          <button className={button} onClick={() => setDialog({ mix, kind: "delete" })}>Delete</button>
        </div>
      </article>)}
    </div>
    {current?.pagination && <Pagination page={page} totalPages={current.pagination.totalPages} onChange={next => { window.location.hash = "#/my-mixes?page=" + next; }} />}
    {dialog && <ManageMix {...dialog} onClose={() => setDialog(null)} onDone={() => { setDialog(null); reload(); }} />}
  </section>;
}
export default function MyMixesPage({ page }) {
  const { status, epoch } = useAuth();
  if (status === "checking") return <p role="status" className="py-8">Checking your session...</p>;
  if (status !== "authed") return <section className="py-10"><h1 className="text-2xl font-bold">My mixes</h1><p className="mt-3">Log in to save and open your private mixes.</p><a className={button + " mt-4 inline-flex"} href={loginHref()}>Log in</a></section>;
  return <MixList key={epoch} page={page} />;
}
