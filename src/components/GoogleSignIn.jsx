import { useAppearance } from "../hooks/useChristmasSeason";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { loadGoogleIdentity } from "../lib/googleIdentity";
import useAuthCooldown from "../auth/useAuthCooldown";

export default function GoogleSignIn({ link = false, disabled = false, password = "" }) {
  const { googleLogin, linkGoogle, epoch, cancelForm } = useAuth();
  const appearance = useAppearance();
  const host = useRef(null);
  const appearanceRef = useRef(appearance);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const cooldown = useAuthCooldown();
  const passwordRef = useRef(password);
  passwordRef.current = password;
  const blocked = useRef(false);
  blocked.current = disabled || busy || cooldown.seconds > 0;
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  useEffect(() => {
    appearanceRef.current = appearance;
    const identity = window.google?.accounts?.id;
    if (clientId && identity && host.current) {
      host.current.replaceChildren();
      identity.renderButton(host.current, { theme: appearance === "dark" ? "filled_black" : "outline", size: "large", width: 280, text: "continue_with" });
    }
  }, [appearance, clientId]);
  useEffect(() => {
    if (!clientId) return;
    let active = true;
    let sending = false;
    loadGoogleIdentity().then(identity => {
      if (!active) return;
      identity.initialize({
        client_id: clientId, auto_select: false, ux_mode: "popup",
        callback: async response => {
          if (!active || sending || blocked.current) return;
          sending = true;
          setBusy(true); setError("");
          try {
            if (link) await linkGoogle(response.credential, passwordRef.current);
            else await googleLogin(response.credential);
          } catch (failure) {
            if (active && failure.name !== "AbortError") {
              cooldown.onError(failure);
              setError(failure.message);
            }
          } finally {
            sending = false;
            if (active) setBusy(false);
          }
        },
      });
      host.current.replaceChildren();
      identity.renderButton(host.current, { theme: appearanceRef.current === "dark" ? "filled_black" : "outline", size: "large", width: 280, text: "continue_with" });
    }).catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; cancelForm(); };
    // A callback is tied to this account and is invalid after unmount/session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, epoch, link, googleLogin, linkGoogle, cancelForm]);
  if (!clientId) return link ? <p className="mt-3 text-sm text-graphite">Google linking is not enabled on this deployment yet.</p> : null;
  return (
    <div className="mt-5 border-t border-dotted border-line pt-5">
      <div inert={disabled || busy || cooldown.seconds > 0 ? true : undefined} aria-busy={busy} className="flex justify-center">
        <div ref={host} />
      </div>
      {busy && <p role="status" className="mt-2 text-sm">Signing in…</p>}
      {cooldown.seconds > 0 && <p role="status" className="mt-2 text-sm">Try again in {cooldown.seconds} seconds.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-drums">{error}</p>}
    </div>
  );
}
