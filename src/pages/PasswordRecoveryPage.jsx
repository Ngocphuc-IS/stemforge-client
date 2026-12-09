import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import TextField from "../components/TextField";
import useAuthCooldown from "../auth/useAuthCooldown";
import { PASSWORD_HINT, passwordError } from "../auth/formValidation";
import { apiFetch } from "../lib/api";

export default function PasswordRecoveryPage({ token = null }) {
  const reset = token !== null;
  const { logout } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const cooldown = useAuthCooldown("recovery");
  useEffect(() => () => pending.current?.abort(), []);
  async function submit(event) {
    event.preventDefault();
    if (pending.current || cooldown.isWaiting()) return;
    setError("");
    const invalid = reset ? passwordError(password) : !username.trim() || username.trim().length > 50;
    if (invalid) { setError(reset ? invalid : "Enter your username."); return; }
    const request = new AbortController();
    pending.current = request; setBusy(true);
    try {
      const result = await apiFetch("/api/auth/" + (reset ? "reset-password" : "forgot-password"), {
        method: "POST", auth: "none", signal: request.signal,
        body: reset ? { token, password } : { username: username.trim() },
      });
      if (!request.signal.aborted) {
        setPassword("");
        if (reset) {
          logout();
          window.location.replace("#/login?reset=1");
        } else setMessage(result.message);
      }
    } catch (failure) {
      if (!request.signal.aborted) { cooldown.onError(failure); setError(failure.message); }
    } finally {
      if (!request.signal.aborted) { pending.current = null; setBusy(false); }
    }
  }
  return (
    <section className="mx-auto w-full max-w-md py-8 md:py-14">
      <h1 className="text-2xl font-bold">{reset ? "Set a new password" : "Forgot your password?"}</h1>
      <p className="mt-2 text-sm text-graphite">{reset ? "Reset links work once and expire after 15 minutes." : "Enter your username to request a link through your linked recovery email. If you have not linked Google or an email, password recovery is unavailable."}</p>
      {message ? <div role="status" className="mt-6 space-y-4"><p>{message}</p><a href="#/login" className="underline">Go to Log in</a></div> : (
        <form onSubmit={submit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-md border border-line bg-paper p-5">
          {error && <p role="alert" className="text-sm text-drums">{error}</p>}
          {reset ? <TextField label="New password" type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} hint={PASSWORD_HINT} disabled={busy} /> :
            <TextField label="Username" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} disabled={busy} />}
          <button type="submit" disabled={busy || cooldown.seconds > 0} className="w-full rounded-sm bg-ink px-5 py-3 font-semibold text-paper disabled:opacity-60">
            {busy ? "Please wait…" : cooldown.seconds > 0 ? "Try again in " + cooldown.seconds + "s" : reset ? "Update password" : "Send reset link"}
          </button>
        </form>
      )}
      <a href="#/login" className="mt-5 inline-block underline">Back to Log in</a>
    </section>
  );
}
