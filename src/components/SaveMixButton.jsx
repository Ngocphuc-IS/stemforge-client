import { fieldRules } from "../lib/formFeedback";
import LiquidButton from "./buttons/LiquidButton";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { ApiError } from "../lib/api";
import { loginHref } from "../auth/next";
import Modal from "./Modal";
import TextField from "./TextField";
import { mixIntents, snapshotFromMixer, confirmsMixWrite } from "../lib/savedMix";
import { createSavedMix, updateSavedMix, fetchSavedMix, readSavedMix } from "../lib/savedMixApi";

const button = "min-h-10 rounded-lg border border-ink px-4 py-2 text-sm font-semibold disabled:opacity-45";
function SaveDialog({ track, engine, savedMix, onSaved, onClose }) {
  const { epoch } = useAuth();
  const pending = mixIntents.read(epoch, track._id);
  const [title, setTitle] = useState(pending?.body.title ?? savedMix?.title ?? track.title);
  const [replace, setReplace] = useState(pending ? pending.kind === "update" : Boolean(savedMix));
  const [intent, setIntent] = useState(pending);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const begin = useOwnerRequest();
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    if (!title.trim() || title.trim().length > 100) { setError("Enter a mix name with 1-100 characters."); return; }
    let attempt = intent;
    if (!attempt) {
      const snapshot = snapshotFromMixer(engine.getSnapshot());
      if (!snapshot) { setError("Wait until all stems are ready before saving."); return; }
      attempt = mixIntents.keep(epoch, track._id, { kind: replace ? "update" : "create",
        mixId: replace ? savedMix._id : null, startedAt: Date.now(),
        body: replace ? { title: title.trim(), snapshot, revision: savedMix.revision } :
          { title: title.trim(), snapshot, trackId: track._id, requestId: crypto.randomUUID() } });
      if (!attempt) return;
      setIntent(attempt);
    }
    if (Date.now() - attempt.startedAt >= 86400000 - 60000) {
      setError("This save is too old to retry safely. Check My mixes before starting another save."); return;
    }
    lock.current = true; setBusy(true); setError("");
    const request = begin();
    try {
      let result;
      try {
        result = readSavedMix(await (attempt.kind === "create" ?
          createSavedMix(attempt.body, request.signal) : updateSavedMix(attempt.mixId, attempt.body, request.signal)));
      } catch (error) {
        if (request.stale() || error.name === "AbortError") return;
        if (attempt.kind === "update" && (error.status === 409 || !error.status || error.status >= 500 || error.status < 300)) {
          const current = readSavedMix(await fetchSavedMix(attempt.mixId, request.signal));
          if (!confirmsMixWrite(current, attempt, track._id)) throw error;
          result = current;
        } else throw error;
      }
      if (request.stale()) return;
      if (!confirmsMixWrite(result, attempt, track._id)) {
        throw new ApiError(409, "This mix has changed since the original save. Check My mixes.");
      }
      mixIntents.clear(epoch, track._id);
      onSaved(result); onClose();
    } catch (error) {
      if (request.stale() || error.name === "AbortError") return;
      // A network/5xx/unreadable result keeps the exact request, even if the dialog is reopened.
      const definite = error.status === 400 || error.status === 404 || error.status === 410;
      if (definite) { mixIntents.clear(epoch, track._id); setIntent(null); }
      setError(error.status === 409 ? "The saved mix changed or this request conflicts. Check My mixes before overwriting anything." :
        (definite ? error.message : "The save result is not confirmed. Retry sends the original name and settings. You can also check My mixes."));
    } finally {
      lock.current = false;
      if (!request.stale()) setBusy(false);
    }
  }
  return <Modal title="Save mix" onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-graphite">Private to your account. Audio stays with the original Track.</p>
      <TextField counterLimit={100} validate={fieldRules.mixTitle} label="Mix name" value={title} onChange={event => setTitle(event.target.value)} disabled={Boolean(intent) || busy} maxLength={100} required />
      {savedMix && <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={replace} disabled={Boolean(intent) || busy} onChange={event => setReplace(event.target.checked)} />
        Update this saved mix instead of creating a new one
      </label>}
      {intent && <p className="text-sm text-graphite">Retry keeps the original name and settings until this save is resolved.</p>}
      {error && <p role="alert" className="text-sm text-drums">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <LiquidButton type="submit" state={busy?"loading":"idle"} disabled={Boolean(fieldRules.mixTitle(title))}>{intent ? "Retry save" : "Save mix"}</LiquidButton>
        <button type="button" className={button} onClick={onClose}>Close</button>
        <a href="#/my-mixes" className="self-center text-sm underline">My mixes</a>
      </div>
    </form>
  </Modal>;
}
export default function SaveMixButton({ track, engine, ready, savedMix, onSaved, onFeedback }) {
  const { status, epoch } = useAuth();
  const [open, setOpen] = useState(false), [saved,setSaved] = useState(false);
  useEffect(()=>{if(!saved)return;const timer=setTimeout(()=>setSaved(false),2500);return()=>clearTimeout(timer);},[saved]);
  if (status !== "authed") return <a href={loginHref()} className={button}>Log in to save a mix</a>;
  return <>
    <LiquidButton disabled={!ready} state={saved?"success":"idle"} onClick={() => { onFeedback(null); setOpen(true); }}>Save mix</LiquidButton>
    {open && <SaveDialog key={epoch} track={track} engine={engine} savedMix={savedMix}
      onSaved={mix => { setSaved(true); onFeedback({ message: "Mix saved privately.", href: "#/my-mixes" }); onSaved(mix); }} onClose={() => setOpen(false)} />}
  </>;
}
