// The supplied transparent artwork is shared by the header and browser icon.
export function LogoMark({ className = "h-12 w-16 sm:h-14 sm:w-20", decorative = false }) {
  return (
    <span className={"brand-mark relative inline-block overflow-hidden shrink-0 " + className}>
      <img
        src="/stemforge-logo.png"
        width="1536"
        height="1024"
        className="brand-symbol absolute left-1/2 top-1/2 h-auto max-w-none w-[140%] -translate-x-1/2 -translate-y-1/2"
        alt={decorative ? "" : "StemForge logo"}
        aria-hidden={decorative ? true : undefined}
      />
    </span>
  );
}

export default function Logo() {
  return (
    <span className="brand-lockup inline-flex items-center gap-2.5 text-ink">
      <LogoMark decorative />
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="font-display text-[22px] leading-none tracking-[-0.045em] sm:text-2xl"><span className="font-medium">Stem</span><span className="font-semibold">Forge</span></span>
        <span className="brand-tagline text-[11px] leading-none font-bold tracking-[0.14em]">STEMS · MIX · SHARE</span>
      </span>
    </span>
  );
}
