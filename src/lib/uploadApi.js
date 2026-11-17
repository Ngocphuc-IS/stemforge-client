import { ApiError, apiFetch, fetchMyTracks } from "./api";

// ---------------------------------------------------------------------------------------------------
// Upload contract. Everything the backend has not confirmed yet is ASSUMED and lives in this file only,
// so Nguyên's API package means editing here (endpoint, field names, limits, response shapes) and nothing else.
//   ASSUMED  POST /api/uploads/audio   multipart field "audio" (field name from the server's own error)  ->  { data: { audioUrl, fileSize, duration? } }
//   ASSUMED  POST /api/tracks          JSON + header Idempotency-Key  ->  { data: <Track with _id> }
// ---------------------------------------------------------------------------------------------------
export const UPLOAD_LIMITS = {
  maxFiles: 4,
  maxFileBytes: 20 * 1024 * 1024, // exactly 20 MiB per file (backend handover)
  extensions: [".mp3", ".wav", ".flac"], // MP3 / WAV / FLAC only (backend handover)
  concurrency: 2, // agreed MVP: at most 2 uploads at once
  stemNameMax: 40, // ASSUMED
  titleMax: 100, // ASSUMED
  bpmMin: 20, // ASSUMED
  bpmMax: 300, // ASSUMED
  tagsMax: 10, // ASSUMED
  descriptionMax: 1000, // ASSUMED
};

// How long the server remembers an Idempotency-Key (its "receipt"). Inside this window the same key + same body
// is answered with the original result. Past it, repeating the request could create a second track, so the
// client must reconcile (look at My tracks) instead of retrying blindly.
// ASSUMED 24 h: replace with the value from the backend handover document.
export const IDEMPOTENCY_RECEIPT_TTL_MS = 24 * 60 * 60 * 1000;
const RECEIPT_SAFETY_MS = 60 * 1000; // stop retrying a little BEFORE the window really ends

const UPLOAD_PATH = "/api/uploads/audio";
// CONFIRMED by the real server's error message: "Upload exactly one file using the audio field, without extra fields."
// So: one file per request, multipart field named "audio", no other form fields.
const UPLOAD_FIELD = "audio";

// The ONE place that knows the shape of an upload response.
export function readUploaded(json) {
  const d = json?.data ?? json ?? {};
  const audioUrl = d.audioUrl ?? d.url ?? null;
  if (!audioUrl) throw new ApiError(200, "The server did not return the uploaded file’s address.");
  return { audioUrl, fileSize: d.fileSize ?? d.size ?? null, duration: d.duration ?? null };
}

// The ONE place that knows where the new track's id is in the create response.
export function readCreated(json) {
  const d = json?.data ?? json ?? {};
  const id = d._id ?? d.id ?? d.track?._id ?? d.track?.id ?? null;
  if (!id) throw new ApiError(200, "The track was created but the server did not return its id.");
  return id;
}

export function uploadStem(file, signal) {
  const form = new FormData();
  form.append(UPLOAD_FIELD, file);
  return apiFetch(UPLOAD_PATH, { method: "POST", body: form, auth: "required", signal }).then(readUploaded);
}

// POST /api/tracks. The same Idempotency-Key + payload is re-sent when the outcome of an attempt is unknown.
export function createTrack(payload, idempotencyKey, signal) {
  return apiFetch("/api/tracks", {
    method: "POST",
    body: payload,
    auth: "required",
    signal,
    headers: { "Idempotency-Key": idempotencyKey },
  }).then(readCreated);
}

// True when a request first sent at `startedAt` is no longer protected by the server's receipt.
export function receiptExpired(startedAt, now = Date.now()) {
  return now - startedAt >= IDEMPOTENCY_RECEIPT_TTL_MS - RECEIPT_SAFETY_MS;
}
export const receiptRemainingMs = (startedAt, now = Date.now()) =>
  Math.max(0, startedAt + IDEMPOTENCY_RECEIPT_TTL_MS - RECEIPT_SAFETY_MS - now);

// What a failed create means for the attempt. The ONE place that decides if the key/body may be dropped.
//   "definite"   4xx answer: nothing was created. The attempt is over, the next one gets a new key.
//   "unknown"    no answer / timeout / 5xx / 429: the track may exist. Keep key + body, retry the SAME request.
//   "unreadable" 2xx whose body could not be read (empty, invalid or cut off): the track WAS created, we just
//                lack its id. Keep key + body.
//   "contention" 409 WITH a Retry-After header: the same key is still being resolved. Keep key + body and
//                retry the SAME request only after the wait (see retryWaitSeconds).
//   "conflict"   any other 409 (key reused with a different body, or no Retry-After): stop, reconcile.
// The contract is read from the status and the header. The message is only a fallback for when the header
// cannot be read (for example a proxy that hides it).
export const CONTENTION_DEFAULT_WAIT_SECONDS = 5;
const CONTENTION_TEXT = /still being resolved|in[ _-]?progress|still processing|being processed|concurrent|in[ _-]?flight/i;
export function classifyCreateError(err) {
  const status = err?.status ?? 0;
  if (status >= 200 && status < 300) return "unreadable";
  if (status === 409) {
    if (err.retryAfter != null) return "contention";
    const text = [err.details?.code, err.details?.error, err.details?.type, err.message].filter(Boolean).join(" ");
    return CONTENTION_TEXT.test(text) ? "contention" : "conflict";
  }
  if (status === 0 || status === 408 || status === 429 || status >= 500) return "unknown";
  return "definite";
}

// Seconds the same request must wait before it may be sent again (0 = no wait). A repeated contention answer
// gives a new value, so the wait always follows the latest answer from the server.
export function retryWaitSeconds(err, kind) {
  if (kind === "contention") return Math.max(1, err.retryAfter ?? CONTENTION_DEFAULT_WAIT_SECONDS);
  if (kind === "unknown" && err.retryAfter > 0) return err.retryAfter; // 429 / 503 with Retry-After
  return 0;
}

// Reconcile: does one of my tracks look like the result of this attempt? Matches on the fields we sent, and on
// creation time when the server gives one. The caller shows the matches and lets the person decide.
const RECONCILE_MAX_PAGES = 10;
const CLOCK_SKEW_MS = 5 * 60 * 1000;
export async function findCreatedTrack(payload, startedAt, signal) {
  const same = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();
  const matches = [];
  for (let page = 1; page <= RECONCILE_MAX_PAGES; page++) {
    const json = await fetchMyTracks({ page, limit: 12 }, signal);
    for (const t of json?.data ?? []) {
      const made = t.createdAt ? Date.parse(t.createdAt) : NaN;
      const recent = Number.isNaN(made) || made >= startedAt - CLOCK_SKEW_MS;
      if (recent && same(t.title, payload.title) && same(t.genre, payload.genre) && same(t.key, payload.key) && Number(t.bpm) === payload.bpm)
        matches.push({ _id: t._id, title: t.title });
    }
    if (page >= (json?.pagination?.totalPages ?? 1)) return { matches, complete: true };
  }
  return { matches, complete: false }; // more tracks than we are willing to scan
}

// stems: [{ name, audioUrl, fileSize, duration }] in mixer order.
export function buildTrackPayload(meta, stems) {
  const payload = {
    title: meta.title.trim(),
    genre: meta.genre.trim(),
    bpm: Number(meta.bpm),
    key: meta.key.trim(),
    tags: meta.tags.split(",").map((t) => t.trim()).filter(Boolean),
    description: meta.description.trim(),
    isPublic: Boolean(meta.isPublic),
    isDownloadable: Boolean(meta.isDownloadable),
    stems: stems.map((s) => {
      const stem = { name: s.name.trim(), audioUrl: s.audioUrl };
      if (Number.isFinite(s.fileSize)) stem.fileSize = s.fileSize;
      if (Number.isFinite(s.duration)) stem.duration = s.duration;
      return stem;
    }),
  };
  if (!payload.description) delete payload.description;
  return payload;
}

// Best effort: read the length of the audio in the browser. null when it cannot be read.
export function readDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    let finished = false;
    const done = (v) => {
      if (finished) return;
      finished = true;
      URL.revokeObjectURL(url);
      resolve(v);
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) ? Math.round(audio.duration * 100) / 100 : null);
    audio.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    audio.src = url;
  });
}
