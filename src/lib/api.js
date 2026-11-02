const API = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "token";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export async function apiFetch(path, { method = "GET", body, signal } = {}) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  // Invalid/expired token on a public endpoint -> drop it and retry as guest.
  if (res.status === 401 && token) {
    clearToken();
    return apiFetch(path, { method, body, signal });
  }

  if (res.status === 204) return null; // DELETE track: no body

  let json = null;
  let bodyError = null;
  try {
    json = await res.json();
  } catch (err) {
    // A request cancelled while its body was being read must stay an AbortError,
    // otherwise callers would see `null` / a fake error from a request they already dropped.
    if (err?.name === "AbortError") throw err;
    bodyError = err; // body is empty or not JSON
  }

  if (!res.ok) {
    const fallback =
      res.status === 429 ? "Too many requests. Please wait a moment." : `Request failed (${res.status})`;
    throw new ApiError(res.status, json?.message ?? fallback);
  }
  // 2xx with an unreadable body is a server problem: never hand `null` to callers that expect { data }.
  if (bodyError) throw new ApiError(res.status, "The server sent an invalid response.");
  return json;
}

// Only params allowed by the contract: page, limit, q, genre, key, bpmMin, bpmMax, tag, sort.
// Empty values are rejected by the server (400), so skip them.
const ALLOWED = ["page", "limit", "q", "genre", "key", "bpmMin", "bpmMax", "tag", "sort"];

export function buildTracksQuery(params = {}) {
  const sp = new URLSearchParams();
  for (const k of ALLOWED) {
    const v = params[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") sp.set(k, String(v).trim());
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const fetchTracks = (params, signal) =>
  apiFetch(`/api/tracks${buildTracksQuery(params)}`, { signal });

export const fetchTrack = (trackId, signal) => apiFetch(`/api/tracks/${trackId}`, { signal });

// Like / unlike: PUT / DELETE, response { data: { trackId, isLiked, likesCount } }
export const setTrackLike = (trackId, like) =>
  apiFetch(`/api/tracks/${trackId}/like`, { method: like ? "PUT" : "DELETE" });
