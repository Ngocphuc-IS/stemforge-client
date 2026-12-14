import BackToTop from "./buttons/BackToTop";
import GridBeamBackground from "./GridBeamBackground";
import UserAvatar from "./UserAvatar";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useId } from "react";
import { listeningSession } from "../lib/listeningSession";
import { mixIntents } from "../lib/savedMix";
import ContinueListening from "./ContinueListening";
import Logo from "./Logo";
import { useAuth } from "../auth/useAuth";
import { loginHref, registerHref } from "../auth/next";
import { useAppearance } from "../hooks/useChristmasSeason";
import StudioSeasonalDecor, { SeasonalSnow } from "./StudioSeasonalDecor";
import ThemeSwitcher from "./ThemeSwitcher";
import BackgroundMusicToggle from "./BackgroundMusicToggle";
import CollapsibleSidebar from "./CollapsibleSidebar";
import NavigationIcon from "./NavigationIcon";
import { readSidebarPreference } from "../lib/navigation";
import "./navigation.css";
const mobileQuery=window.matchMedia('(max-width: 767px)');
const subscribeMobile=listener=>{mobileQuery.addEventListener('change',listener);return()=>mobileQuery.removeEventListener('change',listener);};
const mobileSnapshot=()=>mobileQuery.matches;

const smallBtn = "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-lg border border-white/40 px-3 py-1 text-xs font-medium text-paper hover:bg-white/10";

// Guest, "checking your session", signed in, or "could not check".
function Account() {
  const { status, user, error, logout, retry } = useAuth();

  if (status === "checking") {
    return (
      <div role="status" className="flex items-center gap-2">
        <span className="h-5 w-5 animate-pulse rounded-full bg-white/15" aria-hidden="true" />
        <span className="h-3 w-20 animate-pulse rounded bg-white/15" aria-hidden="true" />
        <span className="sr-only">Checking your session</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-paper/80" title={error}>
          CanÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢t check your session
        </span>
        <button onClick={retry} className={smallBtn}>
          Retry
        </button>
      </div>
    );
  }

  if (status === "authed") {
    const name = user?.username ?? user?.email ?? "Account";
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
        <a href={"#/users/" + user._id} aria-label="My profile"><UserAvatar user={user} className="account-avatar" /></a>
        <a href={"#/users/" + user._id} className="max-w-[8rem] truncate text-xs tracking-wide text-paper/90 sm:max-w-[14rem]" title={name}>
          {name}
        </a>
        <button onClick={logout} className={smallBtn}>
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <span className="hidden text-xs tracking-wide text-paper/80 sm:inline">Guest</span>
      <a href={loginHref()} className={smallBtn}>
        Log in
      </a>
      <a href={registerHref()} className="inline-flex min-h-9 items-center px-1 py-1 text-xs font-medium text-paper/90 underline underline-offset-2 hover:text-paper">
        Register
      </a>
    </div>
  );
}

function ExpiredNotice() {
  const { notice, dismissNotice } = useAuth();
  if (notice !== "expired") return null;
  return (
    <div role="status" className="border-b border-ochre/40 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm text-ink">
        <span>Your session expired. Log in again.</span>
        <a href={loginHref()} onClick={dismissNotice} className="font-medium underline underline-offset-2">
          Log in
        </a>
        <button onClick={dismissNotice} className="ml-auto text-xs text-graphite hover:text-ink">
          Dismiss
        </button>
      </div>
    </div>
  );
}

// route: "list" | "detail" | "mixer" | "my-tracks" | "my-collection" | "upload" | "login" | "register"
export default function AppShell({ route, children, home = false }) {
  const appearance = useAppearance();
  const christmas = appearance === "christmas";
  const { epoch, status } = useAuth();
  const mobile=useSyncExternalStore(subscribeMobile,mobileSnapshot,()=>false),[savedRail,setSavedRail]=useState(()=>readSidebarPreference()),[drawer,setDrawer]=useState(null);
  const menuTrigger=useRef(null),id=useId(),routeKey=route+String(home),open=drawer===routeKey;
  const collapsed=savedRail??(['studio-explore','detail','mixer'].includes(route));
  useEffect(()=>{const changed=()=>setDrawer(null);mobileQuery.addEventListener('change',changed);return()=>mobileQuery.removeEventListener('change',changed);},[]);
  function toggleRail(){const next=!collapsed;setSavedRail(next);try{localStorage.setItem('stemforge.sidebar',next?'rail':'expanded');}catch{/* Preference remains usable in memory. */}}
  function closeDrawer(restore){setDrawer(null);requestAnimationFrame(()=>{if(restore)menuTrigger.current?.focus();else document.getElementById('main')?.focus();});}
  useLayoutEffect(() => { listeningSession.setScope(epoch); mixIntents.setScope(epoch); }, [epoch]);
  return (
    <div className={`stemforge-app studio-theme inline-studio u417-shell u226-scene flex min-h-screen flex-col ${christmas ? "studio-light christmas-theme" : `studio-${appearance}`}`}>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault(); // the hash is used for routing, so move focus by hand
          document.getElementById("main")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>

      <BackToTop />
      <GridBeamBackground route={route} home={home}/>
      {christmas && <SeasonalSnow />}
      <CollapsibleSidebar route={route} home={home} collapsed={collapsed} onToggle={toggleRail} mobile={mobile} open={open} onClose={closeDrawer} signedIn={status==='authed'} id={id}/>
      <div className={'u417-content '+(collapsed?'u417-content-rail':'')} inert={mobile&&open?true:undefined}>
      <div className="studio-masthead u417-masthead">
        <div className="account-strip bg-ink text-paper">
          <div className="u417-toolbar">
            <div className="u417-mobile-brand"><button type="button" className="u417-menu-button" ref={menuTrigger} aria-label="Open navigation" aria-expanded={mobile&&open} aria-controls={id} onClick={()=>setDrawer(routeKey)}><NavigationIcon name="menu"/></button><a href="#/" aria-label="StemForge home"><Logo/></a></div>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
              <BackgroundMusicToggle route={route} />
              <ThemeSwitcher />
              <Account />
            </div>
          </div>
        </div>

        {christmas && <div className="u417-seasonal-decor"><StudioSeasonalDecor/></div>}
      </div>
      <ExpiredNotice />

      <main
        id="main"
        data-route={route}
        tabIndex={-1}
        className={`w-full flex-1 outline-none ${["list", "studio-explore"].includes(route) ? "" : "mx-auto max-w-6xl px-4 pb-16"}`}
      >
        {!["detail", "studio-explore"].includes(route) && <ContinueListening />}
        {children}
      </main>
      {!christmas && route !== "detail" && <footer className="night-footer"><span>StemForge</span><p>Hear every part. Make it yours.</p></footer>}
      </div>
    </div>
  );
}
