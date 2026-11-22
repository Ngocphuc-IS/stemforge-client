import { apiFetch } from "./api";

// GET /api/tracks/liked?page=&limit=  (Bearer token, mandatory)
// The tracks the signed-in account liked, newest Like first. Only page and limit exist on this endpoint
// (anything else is a 400), so this is NOT built with buildTracksQuery and never carries Explore filters.
// auth "required": a rejected token ends the session, there is no guest fallback for a personal list.
export function fetchLikedTracks({ page = 1, limit = 12 } = {}, signal) {
  const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiFetch(`/api/tracks/liked?${sp}`, { auth: "required", signal });
}
