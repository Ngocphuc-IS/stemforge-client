import { decodeSharedMix } from "../lib/sharedMix.js";

// Where to go after logging in. Only in-app hash routes are accepted, never another site.
export function safeNext(raw) {
  if (typeof raw !== "string") return "#/";
  if (raw.length > 200) {
    const match = /^#\/tracks\/[0-9a-f]{24}\?mix=([A-Za-z0-9_-]{1,512})$/.exec(raw);
    return match && decodeSharedMix(match[1]) ? raw : "#/";
  }
  if (!raw.startsWith("#/") || raw.startsWith("#/login") || raw.startsWith("#/register")) return "#/";
  return raw;
}

export const currentNext = () => safeNext(window.location.hash);
export const loginHref = () => `#/login?next=${encodeURIComponent(currentNext())}`;
export const registerHref = () => `#/register?next=${encodeURIComponent(currentNext())}`;
