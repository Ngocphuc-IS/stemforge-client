// Turn an ApiError from the auth endpoints into something a form can show.

// Field messages from a validation response. Accepts { errors: [{ field|path|param, message|msg }] },
// { details: [...] } or { errors: { email: "..." } }.
export function fieldErrorsFrom(err) {
  const out = {};
  const d = err?.details;
  const list = d?.errors ?? d?.details ?? d?.issues;
  if (Array.isArray(list)) {
    for (const e of list) {
      const raw = e?.field ?? e?.path ?? e?.param ?? e?.name;
      const key = Array.isArray(raw) ? raw[raw.length - 1] : String(raw ?? "").split(".").pop();
      const msg = e?.message ?? e?.msg;
      if (key && msg && !out[key]) out[key] = String(msg);
    }
  } else if (list && typeof list === "object") {
    for (const [k, v] of Object.entries(list)) out[k] = Array.isArray(v) ? String(v[0]) : String(v);
  }
  if (!Object.keys(out).length && err?.status === 400) {
    const message = err.message || "";
    if (/^Password must /.test(message)) out.password = message;
    else if (/^Username must /.test(message)) out.username = message;
    else if (message === "Provide a valid email address.") out.email = message;
  }
  return out;
}

// "Email already registered" arrives as 409, or as 400/422 with a message about it.
export function duplicateField(err) {
  const msg = err?.message ?? "";
  const looksTaken = /already|exist|taken|duplicate|in use|registered/i.test(msg);
  if (err?.status === 409 || ((err?.status === 400 || err?.status === 422) && looksTaken)) {
    return /user ?name/i.test(msg) ? "username" : "email";
  }
  return null;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
