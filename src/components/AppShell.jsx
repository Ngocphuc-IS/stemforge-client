import Logo from "./Logo";
import { useAuth } from "../auth/useAuth";
import { loginHref, registerHref } from "../auth/next";

function NavItem({ label, href, active, soon }) {
  const base = "py-2 text-[11px] tracking-[0.1em] whitespace-nowrap uppercase sm:text-xs sm:tracking-[0.2em]";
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
      className={`${base} border-b-2 transition-colors ${
        active ? "border-ochre text-ink" : "border-transparent text-ink/70 hover:text-ink"
      }`}
    >
      {label}
    </a>
  );
}

const smallBtn = "whitespace-nowrap rounded-sm border border-white/30 px-2.5 py-0.5 text-xs tracking-wide text-paper hover:bg-white/10";

function Avatar({ children }) {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-paper text-[9px] font-bold text-ink" aria-hidden="true">
      {children}
    </span>
  );
}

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
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Avatar>{name[0]?.toUpperCase()}</Avatar>
        <span className="max-w-[8rem] truncate text-xs tracking-wide text-paper/90 sm:max-w-[14rem]" title={name}>
          {name}
        </span>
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
      <a href={registerHref()} className="px-1 py-0.5 text-xs tracking-wide text-paper/90 underline underline-offset-2 hover:text-paper">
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
export default function AppShell({ route, children }) {
  return (
    <div className="flex min-h-screen flex-col">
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

      <div className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-1.5 sm:justify-between">
          <p className="hidden text-xs tracking-wide text-paper/70 sm:block">Multi-track stem sharing</p>
          <Account />
        </div>
      </div>

      <ExpiredNotice />

      <header className="border-b border-line bg-chalk">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-1 px-4 pt-4 pb-1 md:py-5">
          <a href="#/" aria-label="StemForge home" className="rounded-sm">
            <Logo />
          </a>
          <nav aria-label="Main" className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 sm:gap-x-7 md:pb-0">
            <NavItem label="Explore" href="#/" active={route === "list" || route === "detail"} />
            <NavItem label="Upload" href="#/upload" active={route === "upload"} />
            <NavItem label="My tracks" href="#/my-tracks" active={route === "my-tracks"} />
            <NavItem label="My collection" href="#/my-collection" active={route === "my-collection"} />
          </nav>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className={`w-full flex-1 outline-none ${route === "list" ? "" : "mx-auto max-w-6xl px-4 pb-16"}`}
      >
        {children}
      </main>
    </div>
  );
}
