import VisibilityField from "../components/forms/VisibilityField";
import ErrorSummary from "../components/forms/ErrorSummary";
import { focusFirstError } from "../lib/formFeedback";
import { useEffect, useRef, useState } from "react";
import TextField from "../components/TextField";
import { useAuth } from "../auth/useAuth";
import { loginHref, registerHref } from "../auth/next";
import { useUploadQueue } from "../hooks/useUploadQueue";
import { UPLOAD_LIMITS as L, buildTrackPayload, classifyCreateError, createTrack, findCreatedTrack, receiptExpired, receiptRemainingMs, retryWaitSeconds } from "../lib/uploadApi";

const btn = "rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black disabled:cursor-not-allowed disabled:opacity-50";
const ghost = "rounded-sm border border-ink px-3 py-1.5 text-xs font-medium text-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-line disabled:text-graphite/60 disabled:hover:bg-transparent disabled:hover:text-graphite/60";
const EMPTY = { title: "", genre: "", bpm: "", key: "", tags: "", description: "", isPublic: true, isDownloadable: false };
const STATUS = { queued: "Waiting", uploading: "Uploading…", done: "Uploaded", error: "Failed" };
const STATUS_TONE = { queued: "text-graphite", uploading: "text-ochre", done: "text-chords", error: "text-drums" };

const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MiB` : `${Math.max(1, Math.round(bytes / 1024))} KiB`);

// Why a create attempt has no clear answer yet (shown above the recovery buttons).
const UNCLEAR = {
  unknown: "We couldn’t confirm whether the track was created.",
  unreadable: "The server accepted the request, but we couldn’t read its answer.",
  contention: "The server is still resolving this request. Retry unlocks when the timer ends.",
  conflict: "The server refused to repeat this request (409).",
  expired: "This request is older than the server’s duplicate protection, so repeating it could create a second track.",
};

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
  const { epoch } = useAuth();
  const [meta, setMeta] = useState(EMPTY);
  const [touched, setTouched] = useState(false); // show field errors after the first try to create
  const [rejected, setRejected] = useState([]);
  // idle | creating | error (definite answer, form open) | unclear (key + body kept, form locked) | created
  const [create, setCreate] = useState({ status: "idle", error: "", why: "" });
  const [check, setCheck] = useState({ state: "idle", matches: [] }); // reconcile: idle | checking | done | failed
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [waitLeft, setWaitLeft] = useState(0); // seconds until the same request may be sent again (Retry-After)
  const retryAt = useRef(0); // the same wait as a timestamp: the handlers read this, the button only shows it
  const formRef=useRef(null),handledJump=useRef(0);
  const [errorJump,setErrorJump]=useState(0);
  useEffect(()=>{if(errorJump!==handledJump.current){handledJump.current=errorJump;const found=validate(meta,q.items);focusFirstError(formRef.current,{...found.e,...found.stems});}},[errorJump,meta,q.items]);
  const fileInput = useRef(null);
  const busyRef = useRef(false);
  // The ONE create intent: { key, payload, startedAt }. Once a request went out and its outcome is unclear, the
  // key and the body are never replaced behind the person's back: retry sends exactly these, anything else is explicit.
  const intent = useRef(null);
  const ctrl = useRef(null);
  const run = useRef(0); // bumped whenever an in-flight answer must be ignored
  const mounted = useRef(true);
  const epochRef = useRef(epoch);

  useEffect(() => {
    epochRef.current = epoch;
  }, [epoch]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      run.current += 1;
      ctrl.current?.abort();
    };
  }, []);

  const { e, stems } = validate(meta, q.items);
  const allDone = q.items.length > 0 && q.items.every((it) => it.status === "done");
  const uploading = q.items.some((it) => it.status === "uploading" || it.status === "queued");
  const failed = q.items.filter((it) => it.status === "error").length;
  const valid = Object.keys(e).length === 0 && Object.keys(stems).length === 0;
  const unclear = create.status === "unclear";
  const locked = create.status === "creating" || create.status === "created" || unclear;

  // Counts the wait down for the button. The handlers do not trust the button: they check retryAt themselves.
  useEffect(() => {
    if (!create.retryAt) return undefined;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((create.retryAt - Date.now()) / 1000));
      setWaitLeft(left);
      if (left <= 0) clearInterval(id);
    }, 500);
    return () => clearInterval(id);
  }, [create.retryAt]);

  // When the server's protection for an unclear request runs out, retrying blindly is no longer safe.
  useEffect(() => {
    if (!unclear || create.why === "conflict" || create.why === "expired" || !intent.current?.startedAt) return undefined;
    const t = setTimeout(() => setCreate((c) => (c.status === "unclear" ? { ...c, why: "expired" } : c)), receiptRemainingMs(intent.current.startedAt));
    return () => clearTimeout(t);
  }, [unclear, create.why]);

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

  // Sends the intent. An answer that arrives after the page was left, the account changed, or the attempt was
  // discarded is ignored completely: no redirect, no state change.
  async function send() {
    const it = intent.current;
    if (!it || busyRef.current) return;
    if (Date.now() < retryAt.current) return; // the server asked us to wait: nothing goes out before that
    if (it.startedAt != null && receiptExpired(it.startedAt)) {
      setCreate({ status: "unclear", error: "", why: "expired" });
      return;
    }
    if (it.startedAt == null) it.startedAt = Date.now();

    const mine = ++run.current;
    const epoch0 = epochRef.current;
    const stale = () => !mounted.current || mine !== run.current || epochRef.current !== epoch0;
    busyRef.current = true;
    setCheck({ state: "idle", matches: [] });
    setCreate({ status: "creating", error: "", why: "" });
    retryAt.current = 0;
    setWaitLeft(0);
    ctrl.current = new AbortController();
    try {
      const id = await createTrack(it.payload, it.key, ctrl.current.signal);
      if (stale()) return;
      intent.current = null;
      setCreate({ status: "created", error: "", why: "" });
      window.location.hash = `#/tracks/${id}`;
    } catch (err) {
      if (err.name === "AbortError" || stale()) return;
      const kind = classifyCreateError(err);
      if (kind === "definite") {
        intent.current = null; // nothing was created: the next attempt is a new one
        setCreate({ status: "error", error: err.message, why: "" });
      } else {
        // Keep key + body. A 2xx we could not read, a 409 or an unknown outcome never drops the intent.
        // The wait always follows the LATEST answer: a repeated contention answer replaces the old one.
        const wait = retryWaitSeconds(err, kind);
        retryAt.current = wait > 0 ? Date.now() + wait * 1000 : 0;
        setWaitLeft(wait);
        setCreate({ status: "unclear", error: err.message, why: kind, retryAt: retryAt.current });
      }
    } finally {
      busyRef.current = false;
    }
  }

  function submit(ev) {
    ev.preventDefault();
    if (busyRef.current || locked) return;
    setTouched(true);
    if (!valid || !allDone) { setErrorJump(n=>n+1);return; }
    const payload = buildTrackPayload(meta, q.items.map((it) => ({ name: it.name, ...it.result, duration: it.result?.duration ?? it.duration })));
    intent.current = { key: crypto.randomUUID(), payload, startedAt: null };
    send();
  }

  // Look at My tracks for a track made by this attempt, and show what was found.
  async function reconcile() {
    const it = intent.current;
    if (!it || check.state === "checking") return;
    const mine = ++run.current;
    const epoch0 = epochRef.current;
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setCheck({ state: "checking", matches: [] });
    try {
      const found = await findCreatedTrack(it.payload, it.startedAt ?? Date.now(), ctrl.current.signal);
      if (!mounted.current || mine !== run.current || epochRef.current !== epoch0) return;
      setCheck({ state: "done", matches: found.matches, complete: found.complete });
    } catch (err) {
      if (err.name === "AbortError" || !mounted.current || mine !== run.current || epochRef.current !== epoch0) return;
      setCheck({ state: "failed", matches: [], error: err.message });
    }
  }

  // Explicit choices only: a new request (new key) or giving the attempt up to edit the form.
  function startNewRequest() {
    if (!intent.current || Date.now() < retryAt.current) return; // the first request may still be running
    intent.current = { key: crypto.randomUUID(), payload: intent.current.payload, startedAt: null };
    send();
  }
  function discardAttempt() {
    run.current += 1;
    ctrl.current?.abort();
    intent.current = null;
    retryAt.current = 0;
    setWaitLeft(0);
    setConfirmDiscard(false);
    setCheck({ state: "idle", matches: [] });
    setCreate({ status: "idle", error: "", why: "" });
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
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-10">
      <section aria-labelledby="stems-h">
        <h2 id="stems-h" className="caps text-lg">Stems</h2>
        <p className="mt-1 text-sm text-graphite">
          Add 1 to {L.maxFiles} audio files ({L.extensions.join(", ")}, up to {Math.round(L.maxFileBytes / 1024 / 1024)} MiB each). The order below is the order in the mixer.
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
                    <TextField fieldKey={it.id} counterLimit={L.stemNameMax} label={`Stem ${i + 1} name`} value={it.name} onChange={(ev) => q.rename(it.id, ev.target.value)} error={touched ? stems[it.id] : undefined} disabled={locked} maxLength={L.stemNameMax + 20} />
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

      {touched && <ErrorSummary scope={formRef} errors={{...e,...stems}} labels={{title:"Title",genre:"Genre",bpm:"BPM",key:"Key",tags:"Tags",description:"Description",...Object.fromEntries(q.items.map((it,i)=>[it.id,`Stem ${i+1} name`]))}}/>}
      <section aria-labelledby="meta-h">
        <h2 id="meta-h" className="caps text-lg">Track details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextField fieldKey="title" counterLimit={L.titleMax} label="Title" value={meta.title} onChange={set("title")} error={show("title")} disabled={locked} maxLength={L.titleMax + 20} />
          </div>
          <TextField fieldKey="genre" label="Genre" value={meta.genre} onChange={set("genre")} error={show("genre")} disabled={locked} placeholder="Electronic" />
          <TextField fieldKey="bpm" label="BPM" type="number" inputMode="numeric" value={meta.bpm} onChange={set("bpm")} error={show("bpm")} disabled={locked} placeholder="120" />
          <TextField fieldKey="key" label="Key" value={meta.key} onChange={set("key")} error={show("key")} disabled={locked} placeholder="Am" />
          <TextField fieldKey="tags" label="Tags" value={meta.tags} onChange={set("tags")} error={show("tags")} disabled={locked} hint="Separate with commas. Optional." />
          <div className="sm:col-span-2">
            <TextField label="Description (optional)" fieldKey="description" multiline rows={3} counterLimit={L.descriptionMax} trimCount={false} value={meta.description} onChange={set("description")} disabled={locked} error={show("description")}/>
          </div>
          <VisibilityField value={meta.isPublic} onChange={isPublic=>setMeta(current=>({...current,isPublic}))} disabled={locked}/>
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
        {unclear && <RecoveryPanel create={create} check={check} confirmDiscard={confirmDiscard} setConfirmDiscard={setConfirmDiscard} waitLeft={waitLeft} onRetry={send} onCheck={reconcile} onNew={startNewRequest} onDiscard={discardAttempt} />}
        {!unclear && (
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={locked || !allDone} className={btn}>
              {create.status === "creating" ? "Creating…" : create.status === "created" ? "Created" : create.status === "error" ? "Try again" : "Create track"}
            </button>
            {help && <p className="text-sm text-graphite">{help}</p>}
            {touched && !valid && allDone && <p className="text-sm text-drums">Fix the highlighted fields.</p>}
          </div>
        )}
      </div>
    </form>
  );
}

// Shown when a create request has no clear answer. The form is locked so the request cannot silently change.
function RecoveryPanel({ create, check, waitLeft, confirmDiscard, setConfirmDiscard, onRetry, onCheck, onNew, onDiscard }) {
  const mustCheck = create.why === "conflict" || create.why === "expired"; // never retry blindly
  const checking = check.state === "checking";
  return (
    <div role="alert" className="space-y-3 rounded-md border border-ochre/60 bg-white p-4 text-sm">
      <p className="font-bold">The track may already exist</p>
      <p>
        {UNCLEAR[create.why] ?? UNCLEAR.unknown} {create.error && create.why !== "expired" && <span className="text-graphite">({create.error})</span>}
      </p>
      <p className="text-graphite">
        {mustCheck
          ? "Check My tracks before creating anything else. Your files and details are kept and locked."
          : "Your files and details are kept and locked. Retrying sends the exact same request, so it cannot create a second track."}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {!mustCheck && (
          <button type="button" className={btn} onClick={onRetry} disabled={waitLeft > 0}>
            {waitLeft > 0 ? `Retry in ${waitLeft}s` : "Retry same request"}
          </button>
        )}
        <button type="button" className={mustCheck ? btn : ghost} onClick={onCheck} disabled={checking}>{checking ? "Checking…" : "Check My tracks"}</button>
        {!confirmDiscard && <button type="button" className={ghost} onClick={() => setConfirmDiscard(true)}>Discard and edit</button>}
      </div>

      {confirmDiscard && (
        <div className="rounded-sm border border-line p-3">
          <p>If the first request did go through, editing and creating again makes a second track.</p>
          <div className="mt-2 flex gap-3">
            <button type="button" className={btn} onClick={onDiscard}>Discard this attempt</button>
            <button type="button" className={ghost} onClick={() => setConfirmDiscard(false)}>Keep it</button>
          </div>
        </div>
      )}

      <div role="status" aria-live="polite">
        {check.state === "failed" && <p className="text-drums">Couldn’t check My tracks. {check.error} Try again.</p>}
        {check.state === "done" && check.matches.length > 0 && (
          <div>
            <p className="font-medium">Found a matching track:</p>
            <ul className="mt-1 space-y-1">
              {check.matches.map((m) => (
                <li key={m._id}><a className="underline" href={`#/tracks/${m._id}`}>Open “{m.title}”</a></li>
              ))}
            </ul>
          </div>
        )}
        {check.state === "done" && check.matches.length === 0 && (
          <div>
            <p className="font-medium">{check.complete ? "No matching track found." : "No match in your latest tracks, but not all of them were checked."}</p>
            <p className="mt-1 text-graphite">If the first request is still being processed, a new request can create a duplicate.</p>
            <button type="button" className={`mt-2 ${ghost}`} onClick={onNew} disabled={waitLeft > 0}>{waitLeft > 0 ? `Create as a new request (wait ${waitLeft}s)` : "Create as a new request"}</button>
          </div>
        )}
      </div>
    </div>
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
