import FeedbackHost from "./components/FeedbackHost";
import ListeningIsland from "./components/ListeningIsland";
import { activePlayer, canRetainMixer } from "./lib/activePlayer";
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import AppShell from "./components/AppShell";
import RouteBoundary from "./components/RouteBoundary";
import TrackListPage from "./pages/TrackListPage";
import StudioExplorePage from "./pages/StudioExplorePage";
import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";
import { safeNext } from "./auth/next";
import { MAX_MIX_TOKEN_LENGTH } from "./lib/sharedMix";

const TrackDetailPage = lazy(() => import("./pages/TrackDetailPage"));
const MixerTestPage = lazy(() => import("./pages/MixerTestPage"));
const PasswordRecoveryPage = lazy(() => import("./pages/PasswordRecoveryPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const InsightsPage = lazy(() => import("./pages/InsightsPage"));
const MyMixesPage = lazy(() => import("./pages/MyMixesPage"));
const MyTracksPage = lazy(() => import("./pages/MyTracksPage"));
const UploadPage = lazy(() => import("./pages/UploadPage"));
const MyCollectionPage = lazy(() => import("./pages/MyCollectionPage"));

function PageLoading() {
  return (
    <section role="status" aria-busy="true" className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-xl font-semibold">Opening page…</h1>
      <p className="mt-2 text-sm text-graphite">Loading the tools you need.</p>
      <div aria-hidden="true" className="studio-skeleton mt-6 space-y-4 rounded-2xl border border-line bg-paper p-5">
        <div className="h-6 w-2/5 rounded bg-stone" />
        <div className="h-3 w-3/4 rounded bg-stone" />
        <div className="h-16 rounded-xl bg-stone" />
      </div>
    </section>
  );
}

// Minimal hash router (no extra dependency yet):
//   #/                   Explore (track list)
//   #/tracks/<trackId>   track detail + mixer
//   #/mixer              mixer test page
//   #/upload             upload stems + create a track
//   #/my-tracks?page=N   the signed-in account's tracks
//   #/my-collection?page=N   the tracks the signed-in account liked
//   #/login, #/register  account forms (optional ?next=<hash> to return to)
const FormsPreviewPage=import.meta.env.DEV && import.meta.env.VITE_FORMS_PREVIEW === "1" ? lazy(()=>import("./pages/FormsPreviewPage")) : null;

function parseRoute(hash) {
  if(import.meta.env.DEV && import.meta.env.VITE_FORMS_PREVIEW === "1" && hash.split("?")[0] === "#/forms-preview")return {name:"forms-preview"};
  const [path, query = ""] = hash.split("?");
  const params = new URLSearchParams(query);
  if (path === "#/explore") return { name: "studio-explore", explore: true };
  if (path === "#/catalog" || ((!path || path === "#/") && window.location.search)) return { name: "list" };
  if (path === "#/mixer") return { name: "mixer" };
  if (path === "#/dashboard") return { name: "dashboard" };
  if (path === "#/charts") return { name: "charts" };
  if (path === "#/upload") return { name: "upload" };
  const profileRoute = /^#\/users\/([a-f0-9]{24})$/i.exec(path);
  if (profileRoute) { const n = Number(params.get("page")); return { name: "profile", userId: profileRoute[1].toLowerCase(), page: Number.isSafeInteger(n) && n > 0 ? n : 1 }; }
  if (path === "#/my-mixes") {
    const page = Number(params.get("page"));
    return { name: "my-mixes", page: Number.isSafeInteger(page) && page > 0 ? page : 1 };
  }
  if (path === "#/my-tracks") {
    const n = Number(params.get("page"));
    return { name: "my-tracks", page: Number.isInteger(n) && n >= 1 ? n : 1 };
  }
  if (path === "#/my-collection") {
    const n = Number(params.get("page"));
    return { name: "my-collection", page: Number.isSafeInteger(n) && n >= 1 ? n : 1 };
  }
  if (path === "#/account") return { name: "account" };
  if (path === "#/forgot-password") return { name: "forgot-password" };
  if (path === "#/reset-password") return { name: "reset-password", token: params.get("token") || "" };
  if (path === "#/login") return { name: "login", next: safeNext(params.get("next")), registered: params.get("registered") === "1", reset: params.get("reset") === "1" };
  if (path === "#/register") return { name: "register", next: safeNext(params.get("next")) };
  const m = /^#\/tracks\/([0-9a-fA-F]{24})$/.exec(path);
  if (m) {
    const mixes = params.getAll("mix");
    const mixToken = mixes.length === 1 && mixes[0].length <= MAX_MIX_TOKEN_LENGTH ? mixes[0] : "";
    return { name: "detail", trackId: m[1].toLowerCase(), mixToken: mixes.length ? mixToken : null, resume: params.get("resume") === "1",
      savedMixId: params.has("savedMix") ? (params.getAll("savedMix").length === 1 && /^[a-f0-9]{24}$/i.test(params.get("savedMix")) ? params.get("savedMix").toLowerCase() : "invalid") : null };
  }
  return { name: "studio-explore", explore: false };
}

function Routes() {
  const { epoch } = useAuth();
  const [nav, setNav] = useState(() => ({hash:window.location.hash, retained:null}));
  const hash=nav.hash;
  useEffect(() => {
    const onChange = () => {
      const hash=window.location.hash;
      setNav(previous => {
        const route=parseRoute(hash), old=parseRoute(previous.hash);
        const retained=route.name==='mixer' ? null : route.name==='detail' ? {...route,scope:epoch} : old.name==='detail' ?
          (canRetainMixer(activePlayer.getSnapshot(),old,epoch) ? {...old,scope:epoch} : null) : previous.retained;
        return {hash,retained};
      });
      if (window.location.hash !== "#/explore") window.scrollTo({ top: 0, behavior: "instant" });
    };
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.addEventListener("hashchange", onChange);
    return () => {
      window.history.scrollRestoration = restoration;
      window.removeEventListener("hashchange", onChange);
    };
  }, [epoch]);

  // Pages reload their data whenever the account changes (login, logout, expiry, switch in another tab),
  // so "liked by me" always belongs to the account that is shown. Their old requests are aborted on unmount.
  const who = epoch;
  const route = parseRoute(hash);
  const selection = route.name === "detail" ? { ...route, scope: epoch } : nav.retained?.scope === epoch ? nav.retained : null;
  const selectionKey = selection ? [selection.trackId, selection.mixToken, selection.savedMixId, selection.scope].join(":") : null;
  useLayoutEffect(() => {
    if (route.name !== 'detail') return;
    const id = requestAnimationFrame(() => document.querySelector('.retained-mixer:not([hidden]) .listening-mixer')?.scrollIntoView({block:'start',behavior:'instant'}));
    return () => cancelAnimationFrame(id);
  }, [hash, route.name]);
  function closePlayer() { activePlayer.getSnapshot()?.engine.pause(); setNav(previous => ({...previous,retained:null})); activePlayer.clear(); }

  return (
    <AppShell route={route.name} home={route.name === "studio-explore" && !route.explore}>
      <FeedbackHost/>
      {import.meta.env.DEV && import.meta.env.VITE_COMMUNITY_PREVIEW === "1" && <span className="uCommunity-badge">LOCAL PREVIEW</span>}
      <ListeningIsland visible={route.name !== "detail"} onClose={closePlayer}/>
      {selection && <div hidden={route.name !== "detail"} className="retained-mixer"><RouteBoundary key={selectionKey}><Suspense fallback={<PageLoading/>}>
        <TrackDetailPage active={route.name === "detail"} key={selectionKey} trackId={selection.trackId} mixToken={selection.mixToken} resume={selection.resume} savedMixId={selection.savedMixId}/>
      </Suspense></RouteBoundary></div>}
      <RouteBoundary key={route.name}>
        <Suspense fallback={<PageLoading />}>
          <div className={route.name === "studio-explore" ? "studio-route" : "studio-route studio-reveal"}>
            {route.name === "forms-preview" && FormsPreviewPage && <FormsPreviewPage/>}
            {route.name === "mixer" && <MixerTestPage />}
            {route.name === "studio-explore" && <StudioExplorePage explore={route.explore} />}
            {["dashboard", "charts"].includes(route.name) && <InsightsPage key={who + route.name} charts={route.name === "charts"} />}
            {route.name === "list" && <TrackListPage key={who} />}
            {route.name === "profile" && <ProfilePage key={route.userId + "-" + who} userId={route.userId} page={route.page} />}
            {route.name === "my-mixes" && <MyMixesPage key={who} page={route.page} />}
            {route.name === "my-tracks" && <MyTracksPage key={who} page={route.page} />}
            {route.name === "my-collection" && <MyCollectionPage key={who} page={route.page} />}
            {route.name === "upload" && <UploadPage key={who} />}
            {route.name === "account" && <AccountPage key={who} />}
            {route.name === "forgot-password" && <PasswordRecoveryPage key={who} />}
            {route.name === "reset-password" && <PasswordRecoveryPage key={who + "-" + route.token} token={route.token} />}
            {route.name === "login" && <LoginPage next={route.next} registered={route.registered} reset={route.reset} />}
            {route.name === "register" && <RegisterPage next={route.next} />}
          </div>
        </Suspense>
      </RouteBoundary>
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
