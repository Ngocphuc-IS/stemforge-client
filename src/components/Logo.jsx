import { useAppearance } from "../hooks/useChristmasSeason";

function HolidayHat() {
  return (
    <svg className="brand-holiday-hat" viewBox="0 0 64 46" aria-hidden="true" focusable="false">
      <path d="M10 32C14 19 22 4 36 5c11 0 16 11 20 20l-9 3c-4-8-8-11-12-10l4 16Z" fill="#b3293b" />
      <path d="M16 29C24 14 29 8 37 8" fill="none" stroke="#e75a58" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 31c9-3 22-3 33 0l-2 10c-12-3-22-3-33 0Z" fill="#fff4dd" stroke="#dfc8a5" strokeWidth="1.5" />
      <circle cx="54" cy="27" r="7" fill="#fff4dd" stroke="#dfc8a5" strokeWidth="1.5" />
    </svg>
  );
}

function HolidaySprig() {
  return (
    <svg className="brand-holiday-sprig" viewBox="0 0 64 32" aria-hidden="true" focusable="false">
      <path d="M29 19C15 4 7 8 4 13l9 2-4 6 12-1 4 6Z" fill="#27724e" />
      <path d="M33 19C44 4 54 5 60 12l-10 3 5 6-13-1-5 7Z" fill="#438452" />
      <path d="M14 15l16 5 20-7" fill="none" stroke="#92b56e" strokeWidth="1.5" />
      <circle cx="28" cy="18" r="4" fill="#dc3947" />
      <circle cx="36" cy="19" r="4" fill="#b51e34" />
      <circle cx="32" cy="25" r="4" fill="#ed5b53" />
      <path className="brand-holiday-note" d="M45 4v9m0-8 7-2v8m-7 0c-5-1-5 5 0 4m7-6c-5-1-5 5 0 4" fill="none" stroke="#e8b65d" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// The supplied transparent artwork is shared by the header and browser icon.
export function LogoMark({ className = "h-12 w-16 sm:h-14 sm:w-20", decorative = false, festive = false }) {
  return (
    <span className={"brand-mark relative inline-block shrink-0 " + className}>
      <span className="absolute inset-0 overflow-hidden">
        <img
          src="/stemforge-logo.png"
          width="1536"
          height="1024"
          className="brand-symbol absolute left-1/2 top-1/2 h-auto max-w-none w-[140%] -translate-x-1/2 -translate-y-1/2"
          alt={decorative ? "" : "StemForge logo"}
          aria-hidden={decorative ? true : undefined}
        />
      </span>
      {festive && <HolidayHat />}
    </span>
  );
}

export default function Logo() {
  const christmas = useAppearance() === "christmas";
  return (
    <span className="brand-lockup inline-flex items-center gap-2 text-ink sm:gap-2.5">
      <LogoMark decorative festive={christmas} />
      <span className="brand-wordmark relative font-display text-[24px] leading-none tracking-[-0.045em] sm:text-[27px]">
        <span className="font-medium">Stem</span><span className="font-semibold">Forge</span>
        {christmas && <HolidaySprig />}
      </span>
    </span>
  );
}
