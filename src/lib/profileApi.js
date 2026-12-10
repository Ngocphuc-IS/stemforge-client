import { apiFetch } from "./api";
export const fetchProfile = (id, signal) => apiFetch("/api/users/" + encodeURIComponent(id), { signal });
export const fetchProfileTracks = (id, page, signal) => apiFetch("/api/users/" + encodeURIComponent(id) + "/tracks?page=" + page + "&limit=12", { signal });
export const updateProfile = (body, signal) => apiFetch("/api/users/me", { method: "PATCH", auth: "required", body, signal });
