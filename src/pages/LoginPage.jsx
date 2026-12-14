import ErrorSummary from "../components/forms/ErrorSummary";
import { focusFirstError } from "../lib/formFeedback";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { takeUsername } from "../auth/handoff";
import { fieldErrorsFrom } from "../auth/authErrors";
import useAuthCooldown from "../auth/useAuthCooldown";
import GoogleSignIn from "../components/GoogleSignIn";
import TextField from "../components/TextField";

export default function LoginPage({ next, registered, reset }) {
  const auth = useAuth();
  const cooldown = useAuthCooldown();
  const [username, setUsername] = useState(() => takeUsername());
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const { cancelForm } = auth;
  useEffect(() => cancelForm, [cancelForm]); // leaving the form cancels a pending request
  const busyRef = useRef(false); // blocks a second submit before React has re-rendered
  const formRef = useRef(null);
  const handledFocus=useRef(0);
  const [focusTick, setFocusTick] = useState(0); // bumps when a submit found errors, to move focus after they render

  // Already signed in (or just became signed in): leave this page.
  useEffect(() => {
    if (auth.status === "authed") window.location.hash = next;
  }, [auth.status, next]);

  // Focus the first invalid field once its error is on screen (a screen reader then reads the message).
  useEffect(() => {
    if (focusTick !== handledFocus.current) { handledFocus.current=focusTick;focusFirstError(formRef.current,errors); }
  }, [focusTick,errors]);

  async function onSubmit(e) {
    e.preventDefault();
    if (busyRef.current || cooldown.isWaiting()) return;

    const found = {};
    if (!username.trim()) found.username = "Enter your username.";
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
      await auth.login({ username: username.trim(), password });
      // the effect above moves to `next` once the state is "authed"
    } catch (err) {
      if (err.name === "AbortError") return; // superseded: another login, sign out, or the form was closed
      cooldown.onError(err);
      const fields = fieldErrorsFrom(err);
      if (err.status === 401) setFormError("Username or password is incorrect.");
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
    <div className="u244-auth">
      <h1 className="caps text-2xl">Log in</h1>
      <p className="mt-2 text-sm text-graphite">Log in to manage your tracks and collection. You can browse and listen as a guest.</p>

      {(registered || reset) && (
        <p role="status" className="mt-5 rounded-sm border border-chords/40 bg-white p-3 text-sm text-ink">
          {reset ? "Password updated. Log in with your new password." : "Account created. Log in to continue."}
        </p>
      )}

      <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-md border border-line bg-paper p-5 sm:p-6">
        {formError && (
          <p role="alert" className="rounded-sm border border-drums/40 bg-white p-3 text-sm text-drums">
            {formError}
          </p>
        )}
        <ErrorSummary errors={errors} labels={{username:"Username",password:"Password"}} scope={formRef}/>
        <TextField
          label="Username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          onChange={(e) => {setUsername(e.target.value);setErrors(old=>({...old,username:undefined}));setFormError("");}}
          error={errors.username}
          disabled={busy}
        />
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {setPassword(e.target.value);setErrors(old=>({...old,password:undefined}));setFormError("");}}
          error={errors.password}
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy || cooldown.seconds > 0}
          className="w-full rounded-sm bg-ink px-5 py-3 text-xs tracking-[0.2em] text-paper uppercase hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Logging in…" : cooldown.seconds > 0 ? "Try again in " + cooldown.seconds + "s" : "Log in"}
        </button>
      </form>
      <a className="mt-4 inline-block text-sm underline" href="#/forgot-password">Forgot your password?</a>
      {import.meta.env.VITE_GOOGLE_CLIENT_ID && <p className="mt-4 text-center text-sm text-graphite">Or use your Google account</p>}
      <GoogleSignIn disabled={busy || cooldown.seconds > 0} />

      <p className="mt-5 text-sm text-graphite">
        No account yet?{" "}
        <a href={`#/register?next=${encodeURIComponent(next)}`} className="font-medium text-ink underline underline-offset-2">
          Register
        </a>
      </p>
    </div>
  );
}
