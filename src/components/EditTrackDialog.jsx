import TagInput from "./inputs/TagInput";
import VisibilityField from "./forms/VisibilityField";
import ErrorSummary from "./forms/ErrorSummary";
import { focusFirstError } from "../lib/formFeedback";
import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import TextField from "./TextField";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { fetchTrackForEdit, isDone, readTrack, updateTrack } from "../lib/manageApi";
import { buildPatch, serverFieldErrors, META_LIMITS, STEM_NAME_MAX, toForm, validateFields } from "../lib/trackFields";

const btn = "rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black disabled:cursor-not-allowed disabled:opacity-50";
const ghost = "rounded-sm border border-ink px-5 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-line disabled:text-graphite/60 disabled:hover:bg-transparent";
const NO_SERVER = { fields: {}, general: "" };

// Load the full track first and save only changed metadata and stem labels.
export default function EditTrackDialog({ track, onClose, onSaved, onGone }) {
  const begin = useOwnerRequest();
  const formEl = useRef(null);
  const busyRef = useRef(false);
  const [load, setLoad] = useState({ state: "loading", error: "", gone: false });
  const [attempt, setAttempt] = useState(0);
  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(null);
  const [touched, setTouched] = useState(false); // field errors show after the first try to save
  const [saving, setSaving] = useState(false);
  const [server, setServer] = useState(NO_SERVER);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const { signal, stale } = begin();
    fetchTrackForEdit(track._id, signal)
      .then((json) => {
        if (stale()) return;
        const full = readTrack(json);
        if (!full) {
          setLoad({ state: "error", error: "The server sent an unexpected answer.", gone: false });
          return;
        }
        setOriginal(toForm(full));
        setForm(toForm(full));
        setLoad({ state: "ready", error: "", gone: false });
      })
      .catch((err) => {
        if (err.name === "AbortError" || stale()) return;
        const missing = err.status === 404;
        setLoad({ state: "error", error: missing ? "This track no longer exists." : err.message, gone: missing });
      });
  }, [track._id, attempt, begin]);

  const retryLoad = () => {
    setLoad({ state: "loading", error: "", gone: false });
    setAttempt((n) => n + 1);
  };

  const local = touched && form ? validateFields(form, original) : {};
  const fieldError = (name) => local[name] ?? server.fields[name];
  const patch = original && form ? buildPatch(original, form) : {};
  const dirty = Object.keys(patch).length > 0;
  const overBudget = patch.title?.length > META_LIMITS.titleMax || patch.description?.length > META_LIMITS.descriptionMax || patch.stemNames?.some(stem => stem.name.length > STEM_NAME_MAX);

  const set = (name) => (ev) => {
    const value = ev.target.type === "checkbox" ? ev.target.checked : ev.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    setServer((s) => ({ fields: { ...s.fields, [name]: undefined }, general: "" })); // the old server message is about the old value
  };

  const setStemName = (stemId, name) => {
    setForm(current => ({
      ...current,
      stemNames: current.stemNames.map(stem => stem.stemId === stemId ? { ...stem, name } : stem),
    }));
    setServer(NO_SERVER);
  };

  async function submit(ev) {
    ev.preventDefault();
    if (busyRef.current || load.state !== "ready" || gone) return; // a second click or Enter while saving does nothing
    setTouched(true);
    if (Object.keys(validateFields(form, original)).length > 0) {
      requestAnimationFrame(() => focusFirstError(formEl.current, validateFields(form, original)));
      return;
    }
    const body = buildPatch(original, form);
    if (Object.keys(body).length === 0) return;

    busyRef.current = true;
    setSaving(true);
    setServer(NO_SERVER);
    const { signal, stale } = begin();
    try {
      await updateTrack(track._id, body, signal);
      if (stale()) return;
      onSaved();
    } catch (err) {
      if (err.name === "AbortError" || stale()) return;
      if (isDone(err)) {
        onSaved(); // the server did it, we only could not read the answer: the refetch shows the truth
      } else if (err.status === 404) {
        setGone(true);
        setServer({ fields: {}, general: "This track no longer exists." });
      } else if (err.status === 400 || err.status === 422) {
        const parsed = serverFieldErrors(err);
        setServer(parsed);
        if (Object.keys(parsed.fields).length)
          requestAnimationFrame(() => focusFirstError(formEl.current, parsed.fields));
      } else if (err.status === 403) {
        setServer({ fields: {}, general: "You can only edit your own tracks." });
      } else {
        setServer({ fields: {}, general: err.message });
      }
    } finally {
      busyRef.current = false;
      if (!stale()) setSaving(false);
    }
  }

  return (
    <Modal title="Edit track" onClose={onClose} busy={saving}>
      {load.state === "loading" && (
        <div aria-busy="true" aria-label="Loading track" className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-sm bg-chalk" />
          ))}
        </div>
      )}

      {load.state === "error" && (
        <div role="alert" className="space-y-4">
          <p className="text-sm text-drums">Couldn’t load this track. {load.error}</p>
          <div className="flex flex-wrap justify-end gap-3">
            {load.gone ? (
              <button type="button" className={btn} onClick={onGone}>Close</button>
            ) : (
              <>
                <button type="button" className={ghost} onClick={onClose}>Cancel</button>
                <button type="button" className={btn} onClick={retryLoad}>Try again</button>
              </>
            )}
          </div>
        </div>
      )}

      {load.state === "ready" && (
        <form ref={formEl} onSubmit={submit} noValidate className="space-y-4">
          <ErrorSummary errors={{...server.fields,...local}} labels={{title:"Title",genre:"Genre",bpm:"BPM",key:"Key",tags:"Tags",description:"Description",coverImageUrl:"Cover image URL",...Object.fromEntries(form.stemNames.map((stem,i)=>[stem.stemId,`Stem ${i+1} name`]))}} scope={formEl}/>
          <TextField fieldKey="title" counterLimit={META_LIMITS.titleMax} label="Title" value={form.title} onChange={set("title")} error={fieldError("title")} disabled={saving || gone} autoComplete="off" />
          {form.stemNames.length > 0 && (
            <fieldset className="rounded-xl border border-line px-3 pb-3">
              <legend className="px-1 text-sm font-semibold text-ink">Stem names</legend>
              <p className="mb-3 text-xs text-graphite">Rename the channels shown in your mixer.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {form.stemNames.map(({ stemId, name }, index) => (
                  <TextField fieldKey={stemId} counterLimit={STEM_NAME_MAX} key={stemId} label={`Stem ${index + 1} name`} value={name}
                    onChange={event => setStemName(stemId, event.target.value)} error={fieldError(stemId)}
                    maxLength={STEM_NAME_MAX} disabled={saving || gone} autoComplete="off" />
                ))}
              </div>
            </fieldset>
          )}
          <TextField fieldKey="coverImageUrl" label="Cover image URL" type="url" value={form.coverImageUrl} onChange={set("coverImageUrl")} error={fieldError("coverImageUrl")} disabled={saving || gone} hint="Use an HTTPS image link, or leave blank for a generated cover." autoComplete="off" />
          <TextField fieldKey="genre" label="Genre" value={form.genre} onChange={set("genre")} error={fieldError("genre")} disabled={saving || gone} autoComplete="off" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField fieldKey="bpm" label="BPM" inputMode="decimal" value={form.bpm} onChange={set("bpm")} error={fieldError("bpm")} disabled={saving || gone} autoComplete="off" />
            <TextField fieldKey="key" label="Key" value={form.key} onChange={set("key")} error={fieldError("key")} disabled={saving || gone} autoComplete="off" />
          </div>
          <TagInput value={form.tags} onChange={value=>set("tags")({target:{value}})} error={fieldError("tags")} disabled={saving || gone} max={META_LIMITS.tagsMax}/>
          <div>
            <TextField label="Description" fieldKey="description" multiline rows={3} counterLimit={META_LIMITS.descriptionMax} value={form.description} onChange={set("description")} disabled={saving || gone} error={fieldError("description")}/>
          </div>
          <VisibilityField value={form.isPublic} onChange={checked=>set("isPublic")({target:{type:"checkbox",checked}})} disabled={saving || gone}/>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isDownloadable} onChange={set("isDownloadable")} disabled={saving || gone} />
            Allow downloads
          </label>

          {server.general && (
            <p role="alert" className="rounded-md border border-drums/40 bg-white p-3 text-sm text-drums">
              {server.general}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {gone ? (
              <button type="button" className={btn} onClick={onGone}>Close</button>
            ) : (
              <>
                {!dirty && !saving && <span className="mr-auto text-xs text-graphite">No changes yet.</span>}
                <button type="button" className={ghost} onClick={onClose} disabled={saving}>Cancel</button>
                <button type="submit" className={btn} disabled={saving || !dirty || Boolean(overBudget)}>{saving ? "Saving…" : "Save changes"}</button>
              </>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}
