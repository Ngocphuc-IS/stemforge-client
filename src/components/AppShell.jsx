import UserAvatar from "./UserAvatar";
import { useLayoutEffect } from "react";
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

function NavItem({ label, href, active, soon }) {
  const base = "inline-flex min-h-11 min-w-0 items-center justify-center rounded-xl px-1 py-2 text-center text-xs leading-tight font-bold min-[360px]:text-[13px] sm:px-3 sm:text-sm";
  if (soon) {
    return (
      <span
        aria-disabled="true"
        title={`${label} is coming soon`}
        className={`${base} flex cursor-not-allowed items-center gap-2 text-ink/40`}
      >
        {label}
        <span className="sr-only sm:not-sr-only sm:rounded-sm sm:border sm:border-ink/20 sm:px-1 sm:py-px sm:text-[9px] sm:normal-case sm:leading-none sm:tracking-normal">
          <span className="sr-only sm:hidden">(coming soon)</span>
          <span className="hidden sm:inline">Soon</span>
        </span>
      </span>
    );
  }
  return (
    <a
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${base} transition-colors ${
        active ? "bg-ink text-paper shadow-sm" : "text-graphite hover:bg-stone hover:text-ink"
      }`}
    >
      {label}
    </a>
  );
}

const smallBtn = "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-lg border border-white/40 px-3 py-1 text-xs font-medium text-paper hover:bg-white/10";

// Guest, "checking your session", signed in, or "could not check".
function Account({ route }) {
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
          Can’t check your session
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
        <a href="#/dashboard" className="inline-flex min-h-9 items-center rounded-lg border border-current/35 px-3 text-xs font-semibold" aria-current={route === "dashboard" ? "page" : undefined}>Dashboard</a>
        <a href="#/my-mixes" aria-current={route === "my-mixes" ? "page" : undefined}
          className="inline-flex min-h-9 items-center rounded-lg border border-current/35 px-3 text-xs font-semibold">My mixes</a>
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
  const { epoch } = useAuth();
  useLayoutEffect(() => { listeningSession.setScope(epoch); mixIntents.setScope(epoch); }, [epoch]);
  return (
    <div className={`stemforge-app studio-theme inline-studio flex min-h-screen flex-col ${christmas ? "studio-light christmas-theme" : `studio-${appearance}`}`}>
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

      {christmas && <SeasonalSnow />}
      <div className="studio-masthead">
        <div className="account-strip bg-ink text-paper">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-3 px-4 py-1.5 sm:justify-between">
            <p className="hidden text-xs tracking-wide text-paper/70 sm:block">Multi-track stem sharing</p>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
              <BackgroundMusicToggle route={route} />
              <ThemeSwitcher />
              <Account route={route} />
            </div>
          </div>
        </div>

        <header className="site-header relative border-b border-line bg-chalk">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 md:py-5">
            <a href="#/" aria-label="StemForge home" className="relative rounded-sm">
              <Logo />
            </a>
            <nav aria-label="Main" className="site-nav insights-nav grid w-full min-w-0 grid-cols-3 gap-1 md:flex md:w-auto md:flex-wrap md:items-center md:gap-2">
              <NavItem label="Home" href="#/" active={home} />
              <NavItem label="Explore" href="#/explore" active={!home && ["studio-explore", "list", "detail"].includes(route)} />
              <NavItem label="Charts" href="#/charts" active={route === "charts"} />
              <NavItem label="Upload" href="#/upload" active={route === "upload"} />
              <NavItem label="My tracks" href="#/my-tracks" active={route === "my-tracks"} />
              <NavItem label="My collection" href="#/my-collection" active={route === "my-collection"} />
            </nav>
          </div>
          {christmas && <StudioSeasonalDecor />}
        </header>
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
  );
}
