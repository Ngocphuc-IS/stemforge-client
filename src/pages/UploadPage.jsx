import { useEffect, useRef, useState } from "react";
import TextField from "../components/TextField";
import { useAuth } from "../auth/useAuth";
import { loginHref, registerHref } from "../auth/next";
import { useUploadQueue } from "../hooks/useUploadQueue";
import { UPLOAD_LIMITS as L, buildTrackPayload, createTrack } from "../lib/uploadApi";

const btn = "rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black disabled:cursor-not-allowed disabled:opacity-50";
const ghost = "rounded-sm border border-ink px-3 py-1.5 text-xs font-medium text-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-line disabled:text-graphite/60 disabled:hover:bg-transparent disabled:hover:text-graphite/60";
const EMPTY = { title: "", genre: "", bpm: "", key: "", tags: "", description: "", isPublic: true, isDownloadable: false };
const STATUS = { queued: "Waiting", uploading: "Uploading…", done: "Uploaded", error: "Failed" };
const STATUS_TONE = { queued: "text-graphite", uploading: "text-ochre", done: "text-chords", error: "text-drums" };

const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// Local checks for what we can know. The server stays the judge of the real limits.
function validate(meta, items) {
  const e = {};
  if (!meta.title.trim()) e.title = "Enter a title.";
  else if (meta.title.trim().length > L.titleMax) e.title = `Use at most ${L.titleMax} characters.`;
  if (!meta.genre.trim()) e.genre = "Enter a genre.";
  const bpm = Number(meta.bpm);
  if (!meta.bpm.trim()) e.bpm = "Enter the BPM.";
  else if (!Number.isInteger(bpm) || bpm < L.bpmMin || bpm > L.bpmMax) e.bpm = `Use a whole number from ${L.bpmMin} to ${L.bpmMax}.`;
  if (!meta.key.trim()) e.key = "Enter the key, like Am.";
  const tags = meta.tags.split(",").map((t) => t.trim()).filter(Boolean);
  if (tags.length > L.tagsMax) e.tags = `Use at most ${L.tagsMax} tags.`;
  if (meta.description.length > L.descriptionMax) e.description = `Use at most ${L.descriptionMax} characters.`;
  const names = new Set();
  const stems = {};
  for (const it of items) {
    const n = it.name.trim();
    if (!n) stems[it.id] = "Name this stem.";
    else if (n.length > L.stemNameMax) stems[it.id] = `Use at most ${L.stemNameMax} characters.`;
    else if (names.has(n.toLowerCase())) stems[it.id] = "Two stems have the same name.";
    names.add(n.toLowerCase());
  }
  return { e, stems };
}

function UploadForm() {
  const q = useUploadQueue();
  const [meta, setMeta] = useState(EMPTY);
  const [touched, setTouched] = useState(false); // show field errors after the first try to create
  const [rejected, setRejected] = useState([]);
  const [create, setCreate] = useState({ status: "idle", error: "" }); // idle | creating | error | created
  const fileInput = useRef(null);
  const busyRef = useRef(false);
  const key = useRef(null); // Idempotency-Key of the current create attempt
  const lastPayload = useRef("");
  const ctrl = useRef(null);

  useEffect(() => () => ctrl.current?.abort(), []);

  const { e, stems } = validate(meta, q.items);
  const allDone = q.items.length > 0 && q.items.every((it) => it.status === "done");
  const uploading = q.items.some((it) => it.status === "uploading" || it.status === "queued");
  const failed = q.items.filter((it) => it.status === "error").length;
  const valid = Object.keys(e).length === 0 && Object.keys(stems).length === 0;
  const locked = create.status === "creating" || create.status === "created";

  // Closing the tab or reloading with work in progress asks first.
  const dirty = (q.items.length > 0 || meta.title.trim() !== "") && create.status !== "created";
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (ev) => {
      ev.preventDefault();
      ev.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (name) => (ev) => setMeta({ ...meta, [name]: ev.target.type === "checkbox" ? ev.target.checked : ev.target.value });
  const show = (name) => (touched ? e[name] : undefined);

  function onPick(ev) {
    setRejected(q.addFiles(ev.target.files));
    ev.target.value = ""; // the same file can be chosen again after removing it
  }

  async function submit(ev) {
    ev.preventDefault();
    if (busyRef.current || locked) return;
    setTouched(true);
    if (!valid || !allDone) return;

    const payload = buildTrackPayload(meta, q.items.map((it) => ({ name: it.name, ...it.result, duration: it.result?.duration ?? it.duration })));
    const sig = JSON.stringify(payload);
    // Same payload after an unknown outcome: reuse the key. Edited payload (or a key we dropped): new key.
    if (!key.current || sig !== lastPayload.current) key.current = crypto.randomUUID();
    lastPayload.current = sig;

    busyRef.current = true;
    setCreate({ status: "creating", error: "" });
    ctrl.current = new AbortController();
    try {
      const id = await createTrack(payload, key.current, ctrl.current.signal);
      setCreate({ status: "created", error: "" });
      window.location.hash = `#/tracks/${id}`;
    } catch (err) {
      if (err.name === "AbortError") return;
      // 4xx (except timeout / too many requests) is a definite answer: the next attempt gets a new key.
      const unknown = !err.status || err.status >= 500 || err.status === 408 || err.status === 429;
      if (!unknown) key.current = null;
      setCreate({ status: "error", error: err.status === 401 ? "Your session expired. Log in again." : err.message });
    } finally {
      busyRef.current = false;
    }
  }

  const help = q.cooldown > 0
    ? "The server limits uploads. Files wait and Retry unlocks when the timer ends."
    : !q.items.length
    ? "Add at least one stem."
    : uploading
      ? "Waiting for the files to finish uploading."
      : failed
        ? "Retry the failed files, or remove them."
        : "";

  return (
    <form onSubmit={submit} noValidate className="space-y-10">
      <section aria-labelledby="stems-h">
        <h2 id="stems-h" className="caps text-lg">Stems</h2>
        <p className="mt-1 text-sm text-graphite">
          Add 1 to {L.maxFiles} audio files ({L.extensions.join(", ")}, up to {Math.round(L.maxFileBytes / 1024 / 1024)} MB each). The order below is the order in the mixer.
        </p>

        <input ref={fileInput} type="file" multiple accept={L.extensions.join(",")} onChange={onPick} className="sr-only" aria-label="Choose stem files" tabIndex={-1} />
        <button type="button" onClick={() => fileInput.current?.click()} disabled={locked || q.items.length >= L.maxFiles} className={`mt-4 ${btn}`}>
          Choose files
        </button>

        {rejected.length > 0 && (
          <ul role="alert" className="mt-3 space-y-1 text-sm text-drums">
            {rejected.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}

        {q.items.length > 0 && (
          <ol className="mt-5 space-y-3" aria-label="Stems in mixer order">
            {q.items.map((it, i) => (
              <li key={it.id} className="rounded-md border border-line bg-paper p-3 sm:p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="tnum mt-2.5 w-5 shrink-0 text-sm text-graphite" aria-hidden="true">{i + 1}</span>
                  <div className="min-w-0 flex-1 basis-48">
                    <TextField label={`Stem ${i + 1} name`} value={it.name} onChange={(ev) => q.rename(it.id, ev.target.value)} error={touched ? stems[it.id] : undefined} disabled={locked} maxLength={L.stemNameMax + 20} />
                    <p className="mt-1 truncate text-xs text-graphite" title={it.file.name}>
                      {it.file.name} · {size(it.file.size)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pt-6">
                    <button type="button" className={ghost} onClick={() => q.move(it.id, -1)} disabled={locked || i === 0} aria-label={`Move stem ${i + 1} up`}>Up</button>
                    <button type="button" className={ghost} onClick={() => q.move(it.id, 1)} disabled={locked || i === q.items.length - 1} aria-label={`Move stem ${i + 1} down`}>Down</button>
                    <button type="button" className={ghost} onClick={() => q.remove(it.id)} disabled={locked} aria-label={`Remove stem ${i + 1}`}>Remove</button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 pl-8 text-sm" role="status">
                  <span className={`font-medium ${STATUS_TONE[it.status]}`}>{STATUS[it.status]}</span>
                  {it.status === "error" && (
                    <>
                      <span className="text-drums">{it.error}</span>
                      <button type="button" className={ghost} onClick={() => q.retry(it.id)} disabled={locked || q.cooldown > 0}>{q.cooldown > 0 ? `Retry in ${q.cooldown}s` : "Retry"}</button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="meta-h">
        <h2 id="meta-h" className="caps text-lg">Track details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextField label="Title" value={meta.title} onChange={set("title")} error={show("title")} disabled={locked} maxLength={L.titleMax + 20} />
          </div>
          <TextField label="Genre" value={meta.genre} onChange={set("genre")} error={show("genre")} disabled={locked} placeholder="Electronic" />
          <TextField label="BPM" type="number" inputMode="numeric" value={meta.bpm} onChange={set("bpm")} error={show("bpm")} disabled={locked} placeholder="120" />
          <TextField label="Key" value={meta.key} onChange={set("key")} error={show("key")} disabled={locked} placeholder="Am" />
          <TextField label="Tags" value={meta.tags} onChange={set("tags")} error={show("tags")} disabled={locked} hint="Separate with commas. Optional." />
          <div className="sm:col-span-2">
            <label htmlFor="desc" className="mb-1 block text-xs tracking-wide text-graphite">Description (optional)</label>
            <textarea id="desc" rows={3} value={meta.description} onChange={set("description")} disabled={locked} aria-invalid={show("description") ? "true" : undefined} className="w-full rounded-sm border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-ink disabled:opacity-60" />
            {show("description") && <p className="mt-1 text-xs text-drums">{e.description}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={meta.isPublic} onChange={set("isPublic")} disabled={locked} />
            Public (anyone can find this track)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={meta.isDownloadable} onChange={set("isDownloadable")} disabled={locked} />
            Allow downloads
          </label>
        </div>
      </section>

      <div className="space-y-3">
        {create.status === "error" && (
          <p role="alert" className="rounded-md border border-drums/40 bg-white p-3 text-sm text-drums">
            Couldn’t create the track. {create.error} Your uploaded files are kept: fix it and try again.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={locked || !allDone} className={btn}>
            {create.status === "creating" ? "Creating…" : create.status === "created" ? "Created" : create.status === "error" ? "Try again" : "Create track"}
          </button>
          {help && <p className="text-sm text-graphite">{help}</p>}
          {touched && !valid && allDone && <p className="text-sm text-drums">Fix the highlighted fields.</p>}
        </div>
      </div>
    </form>
  );
}

export default function UploadPage() {
  const { status, error, retry } = useAuth();
  let body;
  if (status === "checking") body = <p className="text-sm text-graphite" role="status">Checking your session…</p>;
  else if (status === "guest")
    body = (
      <div className="rounded-md border border-dashed border-graphite/40 p-10 text-center">
        <p className="font-bold">Log in to upload a track</p>
        <p className="mt-1 text-sm text-graphite">Uploads belong to your account. Log in or create an account to continue.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a href={loginHref()} className={btn}>Log in</a>
          <a href={registerHref()} className="rounded-sm border border-ink px-5 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper">Register</a>
        </div>
      </div>
    );
  else if (status === "error")
    body = (
      <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
        <p className="font-bold text-drums">Couldn’t check your session</p>
        <p className="mt-1 text-sm text-graphite">{error}</p>
        <button onClick={retry} className={`mt-4 ${btn}`}>Try again</button>
      </div>
    );
  else body = <UploadForm />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="caps mb-6 text-2xl">Upload a track</h1>
      {body}
    </div>
  );
}
