import { useEffect, useState } from "react";
import AppShell from "./components/AppShell";
import TrackListPage from "./pages/TrackListPage";
import TrackDetailPage from "./pages/TrackDetailPage";
import MixerTestPage from "./pages/MixerTestPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import MyTracksPage from "./pages/MyTracksPage";
import UploadPage from "./pages/UploadPage";
import MyCollectionPage from "./pages/MyCollectionPage";
import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";
import { safeNext } from "./auth/next";
import { MAX_MIX_TOKEN_LENGTH } from "./lib/sharedMix";

// Minimal hash router (no extra dependency yet):
//   #/                   Explore (track list)
//   #/tracks/<trackId>   track detail + mixer
//   #/mixer              mixer test page
//   #/upload             upload stems + create a track
//   #/my-tracks?page=N   the signed-in account's tracks
//   #/my-collection?page=N   the tracks the signed-in account liked
//   #/login, #/register  account forms (optional ?next=<hash> to return to)
function parseRoute(hash) {
  const [path, query = ""] = hash.split("?");
  const params = new URLSearchParams(query);
  if (path === "#/mixer") return { name: "mixer" };
  if (path === "#/upload") return { name: "upload" };
  if (path === "#/my-tracks") {
    const n = Number(params.get("page"));
    return { name: "my-tracks", page: Number.isInteger(n) && n >= 1 ? n : 1 };
  }
  if (path === "#/my-collection") {
    const n = Number(params.get("page"));
    return { name: "my-collection", page: Number.isSafeInteger(n) && n >= 1 ? n : 1 };
  }
  if (path === "#/login") return { name: "login", next: safeNext(params.get("next")), registered: params.get("registered") === "1" };
  if (path === "#/register") return { name: "register", next: safeNext(params.get("next")) };
  const m = /^#\/tracks\/([0-9a-fA-F]{24})$/.exec(path);
  if (m) {
    const mixes = params.getAll("mix");
    const mixToken = mixes.length === 1 && mixes[0].length <= MAX_MIX_TOKEN_LENGTH ? mixes[0] : "";
    return { name: "detail", trackId: m[1].toLowerCase(), mixToken: mixes.length ? mixToken : null };
  }
  return { name: "list" };
}

function Routes() {
  const [hash, setHash] = useState(window.location.hash);
  const { epoch } = useAuth();
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  // Pages reload their data whenever the account changes (login, logout, expiry, switch in another tab),
  // so "liked by me" always belongs to the account that is shown. Their old requests are aborted on unmount.
  const who = epoch;
  const route = parseRoute(hash);
  return (
    <AppShell route={route.name}>
      {route.name === "mixer" && <MixerTestPage />}
      {route.name === "detail" && (
        <TrackDetailPage key={`${route.trackId}-${who}-${route.mixToken ?? ""}`} trackId={route.trackId} mixToken={route.mixToken} />
      )}
      {route.name === "list" && <TrackListPage key={who} />}
      {route.name === "my-tracks" && <MyTracksPage key={who} page={route.page} />}
      {route.name === "my-collection" && <MyCollectionPage key={who} page={route.page} />}
      {route.name === "upload" && <UploadPage key={who} />}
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
