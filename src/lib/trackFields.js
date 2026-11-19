// Metadata of a track as the edit form sees it, and the rules for the PATCH body.
// The server stays the judge of the real limits. These are the local checks for what we can know.
// ASSUMED limits, same as the upload form: confirm against the backend handover.
export const META_LIMITS = { titleMax: 100, bpmMin: 20, bpmMax: 300, tagsMax: 10, descriptionMax: 1000 };

export const FIELDS = ["title", "genre", "bpm", "key", "tags", "description", "isPublic", "isDownloadable"];

export const parseTags = (text) => String(text ?? "").split(",").map((t) => t.trim()).filter(Boolean);

// Track from the server -> form values (everything a text input holds is a string).
export function toForm(track) {
  return {
    title: track.title ?? "",
    genre: track.genre ?? "",
    bpm: track.bpm == null ? "" : String(track.bpm),
    key: track.key ?? "",
    tags: Array.isArray(track.tags) ? track.tags.join(", ") : "",
    description: track.description ?? "",
    isPublic: Boolean(track.isPublic),
    isDownloadable: Boolean(track.isDownloadable),
  };
}

// Form values -> JSON types the server expects: bpm a number, tags an array, flags booleans.
export function toJson(form) {
  return {
    title: form.title.trim(),
    genre: form.genre.trim(),
    bpm: Number(form.bpm),
    key: form.key.trim(),
    tags: parseTags(form.tags),
    description: form.description.trim(),
    isPublic: Boolean(form.isPublic),
    isDownloadable: Boolean(form.isDownloadable),
  };
}

// Only the fields that really changed. An empty object means there is nothing to save.
export function buildPatch(original, form) {
  const before = toJson(original);
  const after = toJson(form);
  const patch = {};
  for (const f of FIELDS) {
    if (JSON.stringify(before[f]) !== JSON.stringify(after[f])) patch[f] = after[f];
  }
  return patch;
}

// { field: message } for what is wrong. Empty object = valid.
export function validateFields(form) {
  const e = {};
  const title = form.title.trim();
  if (!title) e.title = "Enter a title.";
  else if (title.length > META_LIMITS.titleMax) e.title = `Use at most ${META_LIMITS.titleMax} characters.`;
  if (!form.genre.trim()) e.genre = "Enter a genre.";
  const bpm = Number(form.bpm);
  if (!String(form.bpm).trim()) e.bpm = "Enter the BPM.";
  else if (!Number.isInteger(bpm) || bpm < META_LIMITS.bpmMin || bpm > META_LIMITS.bpmMax)
    e.bpm = `Use a whole number from ${META_LIMITS.bpmMin} to ${META_LIMITS.bpmMax}.`;
  if (!form.key.trim()) e.key = "Enter the key, like Am.";
  if (parseTags(form.tags).length > META_LIMITS.tagsMax) e.tags = `Use at most ${META_LIMITS.tagsMax} tags.`;
  if (form.description.trim().length > META_LIMITS.descriptionMax) e.description = `Use at most ${META_LIMITS.descriptionMax} characters.`;
  return e;
}

// Reads a 400 into per-field messages when the body names the fields, in any of the usual shapes:
//   { details: [{ field|path|param, message }] }, { errors: [...] }, { errors: { field: "msg" | ["msg"] } }
// Anything it cannot place on a field goes to `general`, so no message is ever lost.
export function serverFieldErrors(err) {
  const body = err?.details ?? {};
  const raw = body.details ?? body.errors ?? body.fieldErrors ?? null;
  const fields = {};
  const nameOf = (path) => {
    const first = String(path ?? "").replace(/^\//, "").split(/[./[]/)[0];
    return FIELDS.includes(first) ? first : null;
  };
  const put = (path, message) => {
    const name = nameOf(path);
    if (name && message && !fields[name]) fields[name] = String(message);
    return Boolean(name);
  };
  if (Array.isArray(raw)) {
    for (const it of raw) put(it?.field ?? it?.path ?? it?.param ?? it?.instancePath, it?.message ?? it?.msg);
  } else if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw)) put(k, Array.isArray(v) ? v[0] : typeof v === "object" ? v?.message : v);
  }
  return { fields, general: Object.keys(fields).length ? "" : err?.message ?? "Request failed." };
}
