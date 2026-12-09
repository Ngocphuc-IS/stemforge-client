import { useEffect, useState } from "react";

export default function useAuthCooldown(group = "auth") {
  const key = "stemforge." + group + ".retryAt";
  function read() {
    try { return Number(sessionStorage.getItem(key)) || 0; } catch { return 0; }
  }
  const [until, setUntil] = useState(read);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const changed = event => {
      if (event.detail.key === key) {
        setUntil(event.detail.until);
        setNow(Date.now());
      }
    };
    window.addEventListener("stemforge:auth-cooldown", changed);
    return () => window.removeEventListener("stemforge:auth-cooldown", changed);
  }, [key]);
  useEffect(() => {
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  function onError(error) {
    if (error.status !== 429) return;
    const deadline = Date.now() + Math.max(error.retryAfter ?? 60, 1) * 1000;
    try { sessionStorage.setItem(key, String(deadline)); } catch { /* storage may be disabled */ }
    window.dispatchEvent(new CustomEvent("stemforge:auth-cooldown", { detail: { key, until: deadline } }));
  }
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  return { seconds, isWaiting: () => Date.now() < Math.max(until, read()), onError };
}
