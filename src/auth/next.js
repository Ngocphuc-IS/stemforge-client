// Where to go after logging in. Only in-app hash routes are accepted, never another site.
export function safeNext(raw) {
  if (typeof raw !== "string" || raw.length > 200) return "#/";
  if (!raw.startsWith("#/") || raw.startsWith("#/login") || raw.startsWith("#/register")) return "#/";
  return raw;
}

export const currentNext = () => safeNext(window.location.hash);
export const loginHref = () => `#/login?next=${encodeURIComponent(currentNext())}`;
export const registerHref = () => `#/register?next=${encodeURIComponent(currentNext())}`;
