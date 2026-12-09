// Metadata of a track as the edit form sees it, and the rules for the PATCH body.
// The server stays the judge of the real limits. These are the local checks for what we can know.
// ASSUMED limits, confirm against the backend handover. BPM has no range here on purpose: the backend
// accepts any finite positive number (96.5 is a valid BPM), so the form must not be stricter than the backend.
export const META_LIMITS = { titleMax: 100, tagsMax: 10, descriptionMax: 1000 };
export const STEM_NAME_MAX = 100;

// A plain decimal like 96 or 96.5 that is finite and above 0. No hex, no exponent, no sign.
export const isPositiveNumber = (text) => {
  const s = String(text ?? "").trim();
  return /^(\d+\.?\d*|\.\d+)$/.test(s) && Number.isFinite(Number(s)) && Number(s) > 0;
};

export const FIELDS = ["title", "genre", "bpm", "key", "tags", "description", "coverImageUrl", "isPublic", "isDownloadable"];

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
    coverImageUrl: track.coverImageUrl ?? "",
    isPublic: Boolean(track.isPublic),
    isDownloadable: Boolean(track.isDownloadable),
    stemNames: (track.stems ?? []).map(({ stemId, name }) => ({ stemId, name })),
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
    coverImageUrl: (form.coverImageUrl ?? "").trim() || null,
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
  const oldNames = new Map(original.stemNames.map(({ stemId, name }) => [stemId, name.trim()]));
  const stemNames = form.stemNames
    .map(({ stemId, name }) => ({ stemId, name: name.trim() }))
    .filter(({ stemId, name }) => oldNames.get(stemId) !== name);
  if (stemNames.length) patch.stemNames = stemNames;
  return patch;
}

// { field: message } for what is wrong. Empty object = valid.
// With `original`, only the fields the person changed are checked: a field they did not touch is never
// a reason to block the save (an older track may hold values the form would not accept for a new one).
export function validateFields(form, original) {
  const patch = original ? buildPatch(original, form) : null;
  const check = new Set(patch ? Object.keys(patch) : FIELDS);
  const e = {};
  for (const { stemId, name } of patch?.stemNames ?? []) {
    if (!name) e[stemId] = "Enter a stem name.";
    else if (name.length > STEM_NAME_MAX) e[stemId] = `Use at most ${STEM_NAME_MAX} characters.`;
  }
  if (check.has("title")) {
    const title = form.title.trim();
    if (!title) e.title = "Enter a title.";
    else if (title.length > META_LIMITS.titleMax) e.title = `Use at most ${META_LIMITS.titleMax} characters.`;
  }
  if (check.has("genre") && !form.genre.trim()) e.genre = "Enter a genre.";
  if (check.has("bpm")) {
    if (!String(form.bpm).trim()) e.bpm = "Enter the BPM.";
    else if (!isPositiveNumber(form.bpm)) e.bpm = "Enter a number above 0, like 96.5.";
  }
  if (check.has("key") && !form.key.trim()) e.key = "Enter the key, like Am.";
  if (check.has("tags") && parseTags(form.tags).length > META_LIMITS.tagsMax) e.tags = `Use at most ${META_LIMITS.tagsMax} tags.`;
  if (check.has("description") && form.description.trim().length > META_LIMITS.descriptionMax) e.description = `Use at most ${META_LIMITS.descriptionMax} characters.`;
  if (check.has("coverImageUrl")) {
    const cover = (form.coverImageUrl ?? "").trim();
    if (cover) {
      try {
        if (new URL(cover).protocol !== "https:") e.coverImageUrl = "Enter an HTTPS image URL.";
      } catch {
        e.coverImageUrl = "Enter an HTTPS image URL.";
      }
    }
  }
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
