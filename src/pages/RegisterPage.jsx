import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/authContext";
import { rememberEmail } from "../auth/handoff";
import { EMAIL_RE, duplicateField, fieldErrorsFrom } from "../auth/authErrors";
import TextField from "../components/TextField";

export default function RegisterPage({ next }) {
  const auth = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const { cancelForm } = auth;
  useEffect(() => cancelForm, [cancelForm]); // leaving the form cancels a pending request
  const busyRef = useRef(false);
  const formRef = useRef(null);
  const [focusTick, setFocusTick] = useState(0); // bumps when a submit found errors, to move focus after they render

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

    // Only "is it filled in" and "does it look like an email" are checked here.
    // Length and character rules belong to the server, whose message is shown under the field.
    const found = {};
    if (!username.trim()) found.username = "Choose a username.";
    if (!email.trim()) found.email = "Enter your email.";
    else if (!EMAIL_RE.test(email.trim())) found.email = "Enter a valid email, like name@example.com.";
    if (!password) found.password = "Choose a password.";
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) {
      setFocusTick((t) => t + 1);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const { signedIn } = await auth.register({ username: username.trim(), email: email.trim(), password });
      if (!signedIn) {
        rememberEmail(email.trim());
        window.location.hash = `#/login?registered=1&next=${encodeURIComponent(next)}`;
      }
    } catch (err) {
      if (err.name === "AbortError") return; // superseded: another login, sign out, or the form was closed
      const fields = fieldErrorsFrom(err);
      const dup = duplicateField(err);
      if (dup === "email") {
        setErrors({ email: "This email is already registered. Log in instead, or use another email." });
        setFocusTick((t) => t + 1);
      } else if (dup === "username") {
        setErrors({ username: "This username is taken. Choose another one." });
        setFocusTick((t) => t + 1);
      }
      else if (Object.keys(fields).length) {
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
      <h1 className="caps text-2xl">Register</h1>
      <p className="mt-2 text-sm text-graphite">Create an account to like tracks. Uploading comes next.</p>

      <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-md border border-line bg-paper p-5 sm:p-6">
        {formError && (
          <p role="alert" className="rounded-sm border border-drums/40 bg-white p-3 text-sm text-drums">
            {formError}
          </p>
        )}
        <TextField
          label="Username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={errors.username}
          disabled={busy}
        />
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
          autoComplete="new-password"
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
          {busy ? "Creating account…" : "Register"}
        </button>
      </form>

      <p className="mt-5 text-sm text-graphite">
        Already have an account?{" "}
        <a href={`#/login?next=${encodeURIComponent(next)}`} className="font-medium text-ink underline underline-offset-2">
          Log in
        </a>
      </p>
    </div>
  );
}
