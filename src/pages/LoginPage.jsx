import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/authContext";
import { takeEmail } from "../auth/handoff";
import { EMAIL_RE, fieldErrorsFrom } from "../auth/authErrors";
import TextField from "../components/TextField";

export default function LoginPage({ next, registered }) {
  const auth = useAuth();
  const [email, setEmail] = useState(() => takeEmail());
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const { cancelForm } = auth;
  useEffect(() => cancelForm, [cancelForm]); // leaving the form cancels a pending request
  const busyRef = useRef(false); // blocks a second submit before React has re-rendered
  const formRef = useRef(null);
  const [focusTick, setFocusTick] = useState(0); // bumps when a submit found errors, to move focus after they render

  // Already signed in (or just became signed in): leave this page.
  useEffect(() => {
    if (auth.status === "authed") window.location.hash = next;
  }, [auth.status, next]);

  // Focus the first invalid field once its error is on screen (a screen reader then reads the message).
  useEffect(() => {
    if (focusTick) formRef.current?.querySelector("[aria-invalid=true]")?.focus();
  }, [focusTick]);

  async function onSubmit(e) {
    e.preventDefault();
    if (busyRef.current) return;

    const found = {};
    if (!email.trim()) found.email = "Enter your email.";
    else if (!EMAIL_RE.test(email.trim())) found.email = "Enter a valid email, like name@example.com.";
    if (!password) found.password = "Enter your password.";
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) {
      setFocusTick((t) => t + 1);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      await auth.login({ email: email.trim(), password });
      // the effect above moves to `next` once the state is "authed"
    } catch (err) {
      if (err.name === "AbortError") return; // superseded: another login, sign out, or the form was closed
      const fields = fieldErrorsFrom(err);
      if (err.status === 401) setFormError("Email or password is incorrect.");
      else if (err.status === 400 && Object.keys(fields).length) {
        setErrors(fields);
        setFocusTick((t) => t + 1);
      }
      else setFormError(err.message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md py-8 md:py-14">
      <h1 className="caps text-2xl">Log in</h1>
      <p className="mt-2 text-sm text-graphite">Log in to like tracks. Browsing and listening need no account.</p>

      {registered && (
        <p role="status" className="mt-5 rounded-sm border border-chords/40 bg-white p-3 text-sm text-ink">
          Account created. Log in to continue.
        </p>
      )}

      <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-md border border-line bg-paper p-5 sm:p-6">
        {formError && (
          <p role="alert" className="rounded-sm border border-drums/40 bg-white p-3 text-sm text-drums">
            {formError}
          </p>
        )}
        <TextField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          disabled={busy}
        />
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-sm bg-ink px-5 py-3 text-xs tracking-[0.2em] text-paper uppercase hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="mt-5 text-sm text-graphite">
        No account yet?{" "}
        <a href={`#/register?next=${encodeURIComponent(next)}`} className="font-medium text-ink underline underline-offset-2">
          Register
        </a>
      </p>
    </div>
  );
}
