import { useState } from "react";
import Logo from "./Logo";
import { clearToken, getToken } from "../lib/api";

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

function Account() {
  const [token, setToken] = useState(() => getToken());

  if (token) {
    return (
      <div className="flex items-center gap-3">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-paper text-[9px] font-bold text-ink" aria-hidden="true">
          You
        </span>
        <span className="hidden text-xs tracking-wide text-paper/80 sm:inline">Signed in</span>
        <button
          onClick={() => {
            clearToken();
            setToken(null);
          }}
          className="rounded-sm border border-white/30 px-2.5 py-0.5 text-xs tracking-wide text-paper hover:bg-white/10"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-paper/70" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
        </svg>
      </span>
      <span className="hidden text-xs tracking-wide text-paper/80 sm:inline">Guest</span>
      <button
        disabled
        title="Login is coming soon"
        className="cursor-not-allowed rounded-sm border border-white/20 px-2.5 py-0.5 text-xs tracking-wide text-paper/60"
      >
        Log in
      </button>
    </div>
  );
}

// route: "list" | "detail" | "mixer"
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1.5">
          <p className="text-xs tracking-wide text-paper/70">Multi-track stem sharing</p>
          <Account />
        </div>
      </div>

      <header className="border-b border-line bg-chalk">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-1 px-4 pt-4 pb-1 md:py-5">
          <a href="#/" aria-label="StemForge home" className="rounded-sm">
            <Logo />
          </a>
          <nav aria-label="Main" className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 sm:gap-x-7 md:pb-0">
            <NavItem label="Explore" href="#/" active={route === "list" || route === "detail"} />
            <NavItem label="Upload" soon />
            <NavItem label="My tracks" soon />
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
