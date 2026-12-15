import { apiFetch } from "./api";

const threadPath = (trackId) => `/api/tracks/${trackId}/comments`;

export function fetchComments(trackId, cursor, signal) {
  const params = cursor ? `?before=${encodeURIComponent(cursor)}` : "";
  return apiFetch(threadPath(trackId) + params, { signal, auth: "optional" });
}

export function createComment(trackId, body, signal) {
  return apiFetch(threadPath(trackId), { method: "POST", body, signal, auth: "required" });
}

export function deleteComment(trackId, commentId, signal) {
  return apiFetch(`${threadPath(trackId)}/${commentId}`, { method: "DELETE", signal, auth: "required" });
}
