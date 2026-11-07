import { STEM_COLORS } from "../lib/visual";

// Four bars of different length = four stems of one track.
export function LogoMark({ className = "h-8 w-8" }) {
  const bars = [20, 13, 18, 9];
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="StemForge logo">
      <rect width="32" height="32" rx="3" fill="#1f3345" />
      {bars.map((w, i) => (
        <rect key={i} x="6" y={7 + i * 5.5} width={w} height="3.5" rx="1.75" fill={STEM_COLORS[i]} />
      ))}
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-3 text-ink">
      <LogoMark />
      <span className="font-display text-lg tracking-[0.22em]">
        <span className="font-light">STEM</span>
        <span className="font-semibold">FORGE</span>
      </span>
    </span>
  );
}
