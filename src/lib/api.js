const API = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "token";

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details; // parsed JSON body of an error response, if any
  }
}

// Session storage: the JWT lives in localStorage under "token" (survives a reload, shared by tabs).
// If storage is blocked (private window), a copy in memory keeps the session until the tab closes.
let memoryToken = null;

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return memoryToken;
  }
}

export function setToken(token) {
  memoryToken = token;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage blocked: memory copy is used */
  }
}

export function clearToken() {
  memoryToken = null;
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

// The server rejected a token we sent (expired / invalid). The auth context listens and shows "Log in again".
const expiredListeners = new Set();
export function onSessionExpired(fn) {
  expiredListeners.add(fn);
  return () => expiredListeners.delete(fn);
}
function emitSessionExpired() {
  expiredListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* a listener must never break a request */
    }
  });
}

// Retry-After is either whole seconds or an HTTP date. Returns seconds (>= 0) or null when absent/unreadable.
export function parseRetryAfter(value) {
  if (value == null || String(value).trim() === "") return null;
  const secs = Number(value);
  if (Number.isFinite(secs)) return secs >= 0 ? Math.ceil(secs) : null;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}

// auth: "optional" (default) public endpoint, token sent if we have one. A rejected token is dropped and the
//                          request is retried as a guest, so Explore and detail keep working.
//       "required"         needs a valid token. A 401 clears the session and throws, the user must log in again.
//       "none"             never sends a token and a 401 is a normal answer (login with wrong password).
export async function apiFetch(path, { method = "GET", body, signal, auth = "optional", headers: extra } = {}) {
  const token = auth === "none" ? null : getToken();
  const headers = { ...extra };
  if (token) headers.Authorization = `Bearer ${token}`;
  // FormData (file upload): the browser sets the multipart Content-Type and boundary itself.
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  // The token we sent was rejected. Only end the session if it is STILL the current one: a slow answer
  // for an old account (A) must not delete the token of the account that logged in meanwhile (B).
  if (res.status === 401 && token) {
    if (getToken() === token) {
      clearToken();
      emitSessionExpired();
      if (auth === "optional") return apiFetch(path, { method, body, signal, auth: "none", headers: extra }); // retry as guest
      throw new ApiError(401, "Your session expired. Log in again.");
    }
    // The session changed while this request was in flight: this answer belongs to an old account.
    if (auth === "optional") return apiFetch(path, { method, body, signal, auth: "none", headers: extra });
    throw new ApiError(401, "Your session changed. Try again.");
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
    const apiError = new ApiError(res.status, json?.message ?? fallback, json);
    // Seconds to wait, when the server says so (readable cross-origin only if it exposes Retry-After).
    // Only set when the header is present and understood, so callers can tell "no header" from "0 seconds".
    if (res.status === 429 || res.status === 409 || res.status === 503) {
      const wait = parseRetryAfter(res.headers.get("Retry-After"));
      if (wait != null) apiError.retryAfter = wait;
    }
    throw apiError;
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

export const fetchTrackFilterOptions = (signal) => apiFetch("/api/tracks/filters", { signal });

// GET /api/tracks/mine (Bearer token). Only page and limit are accepted, so this is NOT built with
// buildTracksQuery and never carries Explore filters.
export function fetchMyTracks({ page = 1, limit = 12 } = {}, signal) {
  const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiFetch(`/api/tracks/mine?${sp}`, { auth: "required", signal });
}

export const fetchTrack = (trackId, signal) => apiFetch(`/api/tracks/${trackId}`, { signal });

// Like / unlike: PUT / DELETE, response { data: { trackId, isLiked, likesCount } }
export const setTrackLike = (trackId, like) =>
  apiFetch(`/api/tracks/${trackId}/like`, { method: like ? "PUT" : "DELETE", auth: "required" });

// ---- Auth ------------------------------------------------------------------------------------------
// POST /api/auth/register  { username, password }
// POST /api/auth/login     { username, password }
// GET  /api/auth/me        (Bearer token)
export const registerUser = (payload, signal) =>
  apiFetch("/api/auth/register", { method: "POST", body: payload, auth: "none", signal });
export const loginUser = (payload, signal) =>
  apiFetch("/api/auth/login", { method: "POST", body: payload, auth: "none", signal });
export const googleLogin = (credential, signal) => apiFetch("/api/auth/google", { method: "POST", body: { credential }, auth: "none", signal });
export const linkGoogle = (credential, password, signal) => apiFetch("/api/auth/google/link", { method: "POST", body: { credential, password }, auth: "required", signal });
export const fetchMe = (signal) => apiFetch("/api/auth/me", { auth: "required", signal });

// The ONE place that knows the shape of auth responses. It accepts { data: { token, user } },
// { token, user } and { data: <user> } so a small difference from Swagger is a one-line fix here.
export function readAuth(json) {
  const d = json?.data ?? json ?? {};
  const token = d.token ?? d.accessToken ?? json?.token ?? json?.accessToken ?? null;
  const user = d.user ?? json?.user ?? (d._id || d.username || d.email ? d : null);
  return { token, user };
}
