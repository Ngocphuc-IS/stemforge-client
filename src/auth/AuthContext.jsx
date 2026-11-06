import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiError,
  clearToken,
  fetchMe,
  getToken,
  loginUser,
  onSessionExpired,
  readAuth,
  registerUser,
  setToken,
} from "../lib/api";

// status: "checking" (a saved token is being verified with GET /api/auth/me)
//         "guest"    no session
//         "authed"   signed in, `user` is set
//         "error"    could not verify the saved session (server unreachable); the token is kept
const AuthContext = createContext(null);

// Lets the register page hand the e-mail to the login page without putting it in the URL.
let pendingEmail = "";
export const rememberEmail = (e) => {
  pendingEmail = e;
};
export const takeEmail = () => {
  const e = pendingEmail;
  pendingEmail = "";
  return e;
};

export function AuthProvider({ children }) {
  const [state, setState] = useState(() =>
    getToken() ? { status: "checking", user: null, error: "" } : { status: "guest", user: null, error: "" },
  );
  const [notice, setNotice] = useState(null); // "expired" | null
  const checkId = useRef(0);
  const abortRef = useRef(null);
  const statusRef = useRef(state.status);
  statusRef.current = state.status;

  const cancelCheck = useCallback(() => {
    checkId.current++;
    abortRef.current?.abort();
  }, []);

  // Ask the server who the saved token belongs to.
  const verify = useCallback(async () => {
    cancelCheck();
    const id = checkId.current;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState({ status: "checking", user: null, error: "" });
    try {
      const { user } = readAuth(await fetchMe(ctrl.signal));
      if (id !== checkId.current) return;
      if (!user) throw new ApiError(200, "The server sent an invalid response.");
      setState({ status: "authed", user, error: "" });
    } catch (err) {
      if (err.name === "AbortError" || id !== checkId.current) return;
      if (err.status === 401) {
        // apiFetch already removed the token and raised the "expired" notice.
        setState({ status: "guest", user: null, error: "" });
      } else {
        setState({ status: "error", user: null, error: err.message });
      }
    }
  }, [cancelCheck]);

  // On load: a saved token is checked once.
  useEffect(() => {
    if (getToken()) verify();
    return () => abortRef.current?.abort();
  }, [verify]);

  // The server rejected our token somewhere (list, like, /me...): back to guest with a notice.
  useEffect(
    () =>
      onSessionExpired(() => {
        cancelCheck();
        setState({ status: "guest", user: null, error: "" });
        setNotice("expired");
      }),
    [cancelCheck],
  );

  // Same browser, other tab: logging in or out there is followed here.
  useEffect(() => {
    function onStorage(e) {
      if (e.key !== "token" && e.key !== null) return;
      if (getToken()) {
        if (statusRef.current === "guest" || statusRef.current === "error") verify();
      } else if (statusRef.current !== "guest") {
        cancelCheck();
        setState({ status: "guest", user: null, error: "" });
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [verify, cancelCheck]);

  const finish = useCallback(
    async (token, user) => {
      setToken(token);
      setNotice(null);
      cancelCheck();
      if (user) setState({ status: "authed", user, error: "" });
      else await verify(); // the response had a token but no user: ask /me
    },
    [cancelCheck, verify],
  );

  // Errors are thrown to the form, which shows them.
  const login = useCallback(
    async ({ email, password }) => {
      const { token, user } = readAuth(await loginUser({ email, password }));
      if (!token) throw new ApiError(200, "The server did not send a login token.");
      await finish(token, user);
    },
    [finish],
  );

  // Resolves { signedIn }. If the server returns a token on register we are signed in; if not, the user logs in next.
  const register = useCallback(
    async ({ username, email, password }) => {
      const { token, user } = readAuth(await registerUser({ username, email, password }));
      if (token) {
        await finish(token, user);
        return { signedIn: true };
      }
      return { signedIn: false };
    },
    [finish],
  );

  const logout = useCallback(() => {
    clearToken();
    cancelCheck();
    setNotice(null);
    setState({ status: "guest", user: null, error: "" });
  }, [cancelCheck]);

  const value = useMemo(
    () => ({
      ...state,
      notice,
      dismissNotice: () => setNotice(null),
      login,
      register,
      logout,
      retry: verify,
    }),
    [state, notice, login, register, logout, verify],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
