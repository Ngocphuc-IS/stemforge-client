import { apiFetch } from "./api";

const ID = /^[0-9a-f]{24}$/i;

// GET /api/tracks/:trackId/stems/:stemId/download  (Bearer token, mandatory, no body, no query)
// Answers 200 JSON { data: { trackId, stemId, downloadUrl, expiresAt } }, NOT a file and not a redirect.
// auth "required": a rejected token ends the session like everywhere else. stemId, never an array index.
// The signed downloadUrl goes to Cloudinary as a plain link: it must never pass through apiFetch (no Bearer there).
export function fetchStemDownload(trackId, stemId, signal) {
  if (!ID.test(String(trackId)) || !ID.test(String(stemId))) {
    const err = new Error("This stem can’t be downloaded.");
    err.status = 400;
    return Promise.reject(err);
  }
  return apiFetch(`/api/tracks/${trackId}/stems/${stemId}/download`, { auth: "required", signal });
}

// A usable link: https, no credentials. Anything else is refused (no javascript:, data:, http:).
export function isSafeDownloadUrl(value) {
  try {
    const u = new URL(String(value));
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}
