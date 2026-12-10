import { useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiFetch } from "../lib/api";
import TextField from "../components/TextField";
import GoogleSignIn from "../components/GoogleSignIn";

export default function AccountPage() {
  const auth = useAuth();
  const [password, setPassword] = useState("");
  const [methods, setMethods] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (auth.status !== "authed") return;
    const request = new AbortController();
    apiFetch("/api/auth/methods", { auth: "required", signal: request.signal })
      .then(result => { if (!request.signal.aborted) setMethods(result.data); })
      .catch(failure => { if (!request.signal.aborted) setError(failure.message); });
    return () => request.abort();
  }, [auth.status, auth.epoch, attempt]);
  if (auth.status !== "authed") return <section className="mx-auto max-w-md py-10"><h1 className="text-2xl font-bold">Account</h1><p className="mt-4"><a href="#/login?next=%23%2Faccount" className="underline">Log in</a> to manage your sign-in methods.</p></section>;
  return (
    <section className="mx-auto max-w-md py-10">
      <a className="mb-4 inline-flex text-sm underline" href={"#/users/" + auth.user._id}>Back to my profile</a><h1 className="text-2xl font-bold">Account settings</h1>
      <p className="mt-4 font-semibold">{auth.user.username}</p>
      {auth.user.email && <p className="mt-1 text-sm">{auth.user.email}</p>}
      {error ? <div role="alert" className="mt-5"><p>{error}</p><button className="mt-2 underline" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</button></div> :
        !methods ? <p role="status" className="mt-5">Loading sign-in methods…</p> :
          methods.googleLinked ? <p role="status" className="mt-5">Google is linked. You can use Continue with Google to log in.</p> :
            <div className="mt-5"><h2 className="font-semibold">Link Google</h2><p className="mt-2 text-sm">Link your Google account to keep your tracks and collection together and recover access if you forget your password.</p>{!auth.user.email && <div className="mt-4"><TextField label="Current StemForge password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} hint="Confirm your password before linking Google." /></div>}<GoogleSignIn link password={password} disabled={!auth.user.email && !password} /></div>}
      {methods?.hasPassword && <a className="mt-6 inline-block underline" href="#/forgot-password">Reset your password</a>}
    </section>
  );
}
