import { useEffect, useState } from "react";
import AppShell from "./components/AppShell";
import TrackListPage from "./pages/TrackListPage";
import TrackDetailPage from "./pages/TrackDetailPage";
import MixerTestPage from "./pages/MixerTestPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { safeNext } from "./auth/next";

// Minimal hash router (no extra dependency yet):
//   #/                   Explore (track list)
//   #/tracks/<trackId>   track detail + mixer
//   #/mixer              mixer test page
//   #/login, #/register  account forms (optional ?next=<hash> to return to)
function parseRoute(hash) {
  const [path, query = ""] = hash.split("?");
  const params = new URLSearchParams(query);
  if (path === "#/mixer") return { name: "mixer" };
  if (path === "#/login") return { name: "login", next: safeNext(params.get("next")), registered: params.get("registered") === "1" };
  if (path === "#/register") return { name: "register", next: safeNext(params.get("next")) };
  const m = /^#\/tracks\/([0-9a-fA-F]{24})$/.exec(path);
  if (m) return { name: "detail", trackId: m[1].toLowerCase() };
  return { name: "list" };
}

function Routes() {
  const [hash, setHash] = useState(window.location.hash);
  const { status } = useAuth();
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  // Public pages reload their data when the visitor logs in or out, so "liked by me" is right.
  const who = status === "guest" ? "guest" : "user";
  const route = parseRoute(hash);
  return (
    <AppShell route={route.name}>
      {route.name === "mixer" && <MixerTestPage />}
      {route.name === "detail" && <TrackDetailPage key={`${route.trackId}-${who}`} trackId={route.trackId} />}
      {route.name === "list" && <TrackListPage key={who} />}
      {route.name === "login" && <LoginPage next={route.next} registered={route.registered} />}
      {route.name === "register" && <RegisterPage next={route.next} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}
