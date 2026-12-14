import ErrorSummary from "../components/forms/ErrorSummary";
import { focusFirstError } from "../lib/formFeedback";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { rememberUsername } from "../auth/handoff";
import { duplicateField, fieldErrorsFrom } from "../auth/authErrors";
import { PASSWORD_HINT, validateRegistration, usernameError, passwordError } from "../auth/formValidation";
import useAuthCooldown from "../auth/useAuthCooldown";
import GoogleSignIn from "../components/GoogleSignIn";
import TextField from "../components/TextField";

export default function RegisterPage({ next }) {
  const auth = useAuth();
  const cooldown = useAuthCooldown();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const { cancelForm } = auth;
  useEffect(() => cancelForm, [cancelForm]); // leaving the form cancels a pending request
  const busyRef = useRef(false);
  const formRef = useRef(null);
  const [tried,setTried]=useState(false);
  const handledFocus=useRef(0);
  const [focusTick, setFocusTick] = useState(0); // bumps when a submit found errors, to move focus after they render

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

    setTried(true);
    const found = validateRegistration({ username, password });
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) {
      setFocusTick((t) => t + 1);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const { signedIn } = await auth.register({ username: username.trim(), password });
      if (!signedIn) {
        rememberUsername(username.trim());
        window.location.hash = `#/login?registered=1&next=${encodeURIComponent(next)}`;
      }
    } catch (err) {
      if (err.name === "AbortError") return; // superseded: another login, sign out, or the form was closed
      cooldown.onError(err);
      const fields = fieldErrorsFrom(err);
      const dup = duplicateField(err);
      if (dup === "username") {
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

  function edit(field,value) {
    if(field==="username")setUsername(value);else setPassword(value);
    setFormError("");
    if(tried)setErrors(current=>({...current,[field]:validateRegistration({username,password,[field]:value})[field]}));
  }

  return (
    <div className="u244-auth">
      <h1>Create your account</h1>
      <p className="mt-2 text-sm text-graphite">Save your favourites, upload stems, and share your mixes.</p>

      <p className="mt-2 text-sm text-graphite">Create a username and password. An email address is not required.</p>
      <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-md border border-line bg-paper p-5 sm:p-6">
        {formError && (
          <p role="alert" className="rounded-sm border border-drums/40 bg-white p-3 text-sm text-drums">
            {formError}
          </p>
        )}
        <ErrorSummary errors={errors} labels={{username:"Username",password:"Password"}} scope={formRef}/>
        <TextField
          validate={usernameError}
          label="Username"
          name="username"
          hint="Use 2-50 letters, numbers, dots, underscores, or hyphens. No email is required."
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          onChange={(e) => edit("username",e.target.value)}
          error={errors.username}
          disabled={busy}
        />
        <TextField
          validate={passwordError}
          label="Password"
          type="password"
          name="password"
          hint={PASSWORD_HINT}
          autoComplete="new-password"
          value={password}
          onChange={(e) => edit("password",e.target.value)}
          error={errors.password}
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy || cooldown.seconds > 0}
          className="w-full rounded-sm bg-ink px-5 py-3 text-xs tracking-[0.2em] text-paper uppercase hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Creating account…" : cooldown.seconds > 0 ? "Try again in " + cooldown.seconds + "s" : "Create account"}
        </button>
      </form>
      {import.meta.env.VITE_GOOGLE_CLIENT_ID && <p className="mt-4 text-center text-sm text-graphite">Or use your Google account</p>}
      <GoogleSignIn disabled={busy || cooldown.seconds > 0} />

      <p className="mt-5 text-sm text-graphite">
        Already have an account?{" "}
        <a href={`#/login?next=${encodeURIComponent(next)}`} onClick={() => rememberUsername(username.trim())} className="font-medium text-ink underline underline-offset-2">
          Log in
        </a>
      </p>
    </div>
  );
}
