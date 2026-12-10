import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiError,
  clearToken,
  fetchMe,
  getToken,
  loginUser,
  googleLogin as googleLoginRequest,
  linkGoogle as linkGoogleRequest,
  onSessionExpired,
  readAuth,
  registerUser,
  setToken,
} from "../lib/api";
import { AuthContext } from "./useAuth";

// status: "checking" (a saved token is being verified with GET /api/auth/me)
//         "guest"    no session
//         "authed"   signed in, `user` is set
//         "error"    could not verify the saved session (server unreachable); the token is kept
// epoch: goes up every time the account behind this tab changes (login, logout, expiry, other tab).
//        Pages that show personal data use it as a React key, so they reload for the new account.
//
// Every async step (login, register, /me check) runs as an "operation" with a generation number.
// Starting a new operation, signing out, or a token change from another tab cancels the older ones,
// so a late answer for account A can never replace the session of account B.

const abortError = () => new DOMException("Superseded", "AbortError");

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => ({
    status: getToken() ? "checking" : "guest",
    user: null,
    error: "",
    epoch: 0,
  }));
  const [notice, setNotice] = useState(null); // "expired" | null

  const gen = useRef(0); // generation of the newest operation
  const ctrl = useRef(null); // its AbortController
  const kind = useRef(null); // "form" (login/register) or "check"
  const sessionToken = useRef(getToken()); // token this tab's state belongs to
  const syncRef = useRef(null);

  const begin = useCallback((k) => {
    gen.current += 1;
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    kind.current = k;
    return { id: gen.current, signal: ctrl.current.signal };
  }, []);

  const cancel = useCallback(() => {
    gen.current += 1;
    ctrl.current?.abort();
    ctrl.current = null;
    kind.current = null;
  }, []);

  // Ask the server who the current token belongs to.
  const check = useCallback(async (op) => {
    try {
      const { user } = readAuth(await fetchMe(op.signal));
      if (op.id !== gen.current) return;
      if (!user) throw new ApiError(200, "The server sent an invalid response.");
      setState((s) => ({ ...s, status: "authed", user, error: "" }));
    } catch (err) {
      if (err.name === "AbortError" || op.id !== gen.current) return;
      if (err.status === 401) {
        // Either apiFetch dropped our token and told the listener (which already moved us to guest and
        // cancelled this check), or the token had changed under us: follow it.
        syncRef.current?.();
      } else {
        setState((s) => ({ ...s, status: "error", user: null, error: err.message }));
      }
    }
  }, []);

  // Make the state match the token in storage (another tab changed it, or we missed an event).
  const sync = useCallback(() => {
    const t = getToken();
    if (t === sessionToken.current) return;
    sessionToken.current = t;
    const op = begin("check");
    if (!t) {
      setState((s) => ({ status: "guest", user: null, error: "", epoch: s.epoch + 1 }));
      return;
    }
    setState((s) => ({ status: "checking", user: null, error: "", epoch: s.epoch + 1 }));
    check(op);
  }, [begin, check]);

  useEffect(() => {
    syncRef.current = sync;
  }, [sync]);

  // On load: a saved token is checked once.
  useEffect(() => {
    if (sessionToken.current) check(begin("check"));
    return cancel;
  }, [begin, check, cancel]);

  // The server rejected the token this tab was using: back to guest with a notice.
  useEffect(
    () =>
      onSessionExpired(() => {
        cancel();
        sessionToken.current = null;
        setState((s) => ({ status: "guest", user: null, error: "", epoch: s.epoch + 1 }));
        setNotice("expired");
      }),
    [cancel],
  );

  // Another tab logged in, out, or switched account.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "token" || e.key === null) sync();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sync]);

  // Only the operation that is still the newest may change the session.
  const finish = useCallback(
    async (op, token, user) => {
      if (op.id !== gen.current) throw abortError();
      setToken(token);
      sessionToken.current = token;
      setNotice(null);
      if (user) {
        cancel();
        setState((s) => ({ status: "authed", user, error: "", epoch: s.epoch + 1 }));
      } else {
        // the response had a token but no user: ask /me
        const next = begin("check");
        setState((s) => ({ status: "checking", user: null, error: "", epoch: s.epoch + 1 }));
        await check(next);
      }
    },
    [begin, cancel, check],
  );

  // Errors are thrown to the form, which shows them. A superseded operation throws an AbortError,
  // which the forms ignore.
  const login = useCallback(
    async ({ username, password }) => {
      const op = begin("form");
      let result;
      try { result = await loginUser({ username, password }, op.signal); }
      catch (error) { if (op.id !== gen.current) throw abortError(); throw error; }
      const { token, user } = readAuth(result);
      if (op.id !== gen.current) throw abortError();
      if (!token) throw new ApiError(200, "The server did not send a login token.");
      await finish(op, token, user);
    },
    [begin, finish],
  );

  // Resolves { signedIn }. If the server returns a token on register we are signed in; if not, the user logs in next.
  const register = useCallback(
    async ({ username, password }) => {
      const op = begin("form");
      let result;
      try { result = await registerUser({ username, password }, op.signal); }
      catch (error) { if (op.id !== gen.current) throw abortError(); throw error; }
      const { token, user } = readAuth(result);
      if (op.id !== gen.current) throw abortError();
      if (token) {
        await finish(op, token, user);
        return { signedIn: true };
      }
      return { signedIn: false };
    },
    [begin, finish],
  );

  const googleLogin = useCallback(async credential => {
    const op = begin("form");
    let result;
    try { result = await googleLoginRequest(credential, op.signal); }
    catch (error) { if (op.id !== gen.current) throw abortError(); throw error; }
    if (op.id !== gen.current) throw abortError();
    const { token, user } = readAuth(result);
    if (!token || !user) throw new ApiError(200, "Google sign-in returned an invalid response.");
    await finish(op, token, user);
  }, [begin, finish]);

  const linkGoogle = useCallback(async (credential, password) => {
    const op = begin("form");
    let result;
    try { result = await linkGoogleRequest(credential, password, op.signal); }
    catch (error) { if (op.id !== gen.current) throw abortError(); throw error; }
    if (op.id !== gen.current) throw abortError();
    const { token, user } = readAuth(result);
    if (!token || !user) throw new ApiError(200, "Google linking returned an invalid response.");
    await finish(op, token, user);
  }, [begin, finish]);

  // A form that is closed (user went to another page) must not sign anyone in afterwards.
  const cancelForm = useCallback(() => {
    if (kind.current === "form") cancel();
  }, [cancel]);

  const logout = useCallback(() => {
    clearToken();
    window.google?.accounts?.id?.disableAutoSelect();
    cancel();
    sessionToken.current = null;
    setNotice(null);
    setState((s) => ({ status: "guest", user: null, error: "", epoch: s.epoch + 1 }));
  }, [cancel]);

  const retry = useCallback(() => {
    const op = begin("check");
    setState((s) => ({ ...s, status: "checking", error: "" }));
    check(op);
  }, [begin, check]);

  const dismissNotice = useCallback(() => setNotice(null), []);

  // A successful owner-only profile response can refresh the public avatar without
  // restarting authentication or accepting private fields from a stale account.
  const updatePublicProfile = useCallback(profile => {
    if (getToken() !== sessionToken.current) return;
    setState(current => current.status === "authed" && current.user?._id === profile._id ?
      { ...current, user: { ...current.user, avatarUrl: profile.avatarUrl } } : current);
  }, []);

  const value = useMemo(
    () => ({ ...state, notice, dismissNotice, login, register, googleLogin, linkGoogle, cancelForm, logout, retry, updatePublicProfile }),
    [state, notice, dismissNotice, login, register, googleLogin, linkGoogle, cancelForm, logout, retry, updatePublicProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
