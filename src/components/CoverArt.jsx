import { useId, useState } from "react";
import { STEM_COLORS, hashString, seededRandom } from "../lib/visual";

// Keep the owner's real cover. The deterministic fallback uses channel bars in
// Light/Christmas and ribbon artwork in Night Studio; these are decorative,
// not a waveform or an image uploaded on the owner's behalf.
export default function CoverArt({ track, className = "" }) {
  const [brokenUrl, setBrokenUrl] = useState(null);
  const artId = useId();
  if (track.coverImageUrl && track.coverImageUrl !== brokenUrl) {
    return (
      <img
        src={track.coverImageUrl}
        onError={() => setBrokenUrl(track.coverImageUrl)}
        referrerPolicy="no-referrer"
        alt={`Cover of ${track.title}`}
        loading="lazy"
        className={`${className} object-cover`}
      />
    );
  }

  const count = Math.min(Math.max(track.stems?.length ?? 1, 1), 4);
  const seed = hashString(String(track._id));
  const rand = seededRandom(seed);
  const palettes = [
    ["#10312e", "#67b7a5", "#e7e5b3", "#d89b45"],
    ["#162d42", "#578da8", "#d2dfe1", "#d2a770"],
    ["#442c2b", "#b9805c", "#edcb9c", "#5f8c74"],
    ["#293b2e", "#73977c", "#e2c975", "#b57949"],
  ];
  const palette = palettes[Math.abs(seed) % palettes.length];
  const bend = Math.abs(seed) % 20 - 10;
  const barH = 11;
  const gap = 6;
  const total = count * barH + (count - 1) * gap;
  const y0 = (100 - total) / 2;

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Generated cover for ${track.title}`}
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${artId}-ribbon`} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor={palette[0]} /><stop offset=".4" stopColor={palette[1]} /><stop offset=".65" stopColor={palette[2]} /><stop offset="1" stopColor={palette[3]} />
        </linearGradient>
      </defs>
      <g className="cover-night-art" aria-hidden="true">
        <rect width="100" height="100" fill={palette[0]} />
        <path d={`M-8 60C22 ${3 + bend} 27 ${92 - bend} 59 45S87 8 110 3v100H-8Z`} fill={`url(#${artId}-ribbon)`} />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M-8 ${60 + i * 1.8}C22 ${3 + bend + i * 3} 27 ${92 - bend + i} 59 ${45 + i * 1.5}S87 ${8 + i * 2} 110 ${3 + i * 1.4}`} fill="none" stroke="#f4edbf" strokeWidth=".35" opacity={.18 + i * .025} />)}
        {Array.from({ length: count }, (_, i) => <path key={i} d={`M-10 ${93 - i * 3}Q45 ${62 - i * 7} 110 ${97 - i * 4}`} fill="none" stroke={STEM_COLORS[i]} strokeWidth="1.1" opacity=".65" />)}
      </g>
      <g className="cover-legacy-art">
      <rect width="100" height="100" fill="#1f3345" />
      {Array.from({ length: count }, (_, i) => {
        const len = 34 + rand() * 42; // 34..76
        return (
          <rect key={i} x="12" y={y0 + i * (barH + gap)} width={len} height={barH} rx={barH / 2} fill={STEM_COLORS[i]} />
        );
      })}
      </g>
    </svg>
  );
}
