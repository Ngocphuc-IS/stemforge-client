import { ApiError, apiFetch } from "./api";
import { savedSnapshotToMix } from "./savedMix";
export const fetchSavedMix = (id, signal) => apiFetch("/api/mixes/" + encodeURIComponent(id), { auth: "required", signal });
export const fetchSavedMixes = (page, signal) => apiFetch("/api/mixes/mine?page=" + page + "&limit=12", { auth: "required", signal });
export const createSavedMix = (body, signal) => apiFetch("/api/mixes", { method: "POST", auth: "required", body, signal });
export const updateSavedMix = (id, body, signal) => apiFetch("/api/mixes/" + id, { method: "PATCH", auth: "required", body, signal });
export const deleteSavedMix = (id, revision, signal) => apiFetch("/api/mixes/" + id, { method: "DELETE", auth: "required", body: { revision }, signal });
export function readSavedMix(json) {
  const mix = json?.data;
  if (!mix || !/^[a-f0-9]{24}$/.test(mix._id) || !/^[a-f0-9]{24}$/.test(mix.trackId) ||
      !Number.isSafeInteger(mix.revision) || mix.revision < 1 || !savedSnapshotToMix(mix.snapshot)) throw new ApiError(200, "The save response could not be read. Retry the same save.");
  return mix;
}
