// One vector source for the header mark and browser favicon.
export function LogoMark({ className = "h-10 w-10", decorative = false }) {
  return (
    <img src="/stemforge-mark.svg" width="40" height="40" className={`${className} shrink-0`} alt={decorative ? "" : "StemForge logo"} aria-hidden={decorative ? true : undefined} />
  );
}

export default function Logo() {
  return (
    <span className="brand-lockup inline-flex items-center gap-2.5 text-ink">
      <LogoMark decorative />
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="font-display text-[22px] leading-none tracking-[-0.045em] sm:text-2xl"><span className="font-medium">Stem</span><span className="font-semibold">Forge</span></span>
        <span className="text-[8px] leading-none font-medium tracking-[0.16em] text-graphite">STEMS · MIX · SHARE</span>
      </span>
    </span>
  );
}
