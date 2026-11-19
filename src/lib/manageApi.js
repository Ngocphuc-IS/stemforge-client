import { apiFetch } from "./api";

// Owner actions on one track. All three need a valid token: a 401 ends the session in apiFetch.

// GET /api/tracks/:id for the edit form. The list may leave out fields (description, downloads),
// so the form starts from the full track and never overwrites a field it has not seen.
export const fetchTrackForEdit = (trackId, signal) => apiFetch(`/api/tracks/${trackId}`, { auth: "required", signal });

// PATCH /api/tracks/:id with ONLY the metadata that changed. Never stems, artistId, ids or cover.
export const updateTrack = (trackId, patch, signal) =>
  apiFetch(`/api/tracks/${trackId}`, { method: "PATCH", body: patch, auth: "required", signal });

// DELETE /api/tracks/:id answers 204 with no body (apiFetch returns null). It removes the Track record only.
export const deleteTrack = (trackId, signal) => apiFetch(`/api/tracks/${trackId}`, { method: "DELETE", auth: "required", signal });

// { data: track } or a bare track. null when the answer has no usable track.
export function readTrack(json) {
  const t = json?.data ?? json;
  return t && typeof t === "object" && t._id ? t : null;
}

// A 2xx whose body could not be read still means the server did it. apiFetch reports that as an ApiError
// with the 2xx status, so the callers treat it as success and refetch the list for the truth.
export const isDone = (err) => err?.status >= 200 && err?.status < 300;
