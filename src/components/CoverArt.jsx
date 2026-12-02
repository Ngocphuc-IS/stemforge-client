import { useState } from "react";
import { STEM_COLORS, hashString, seededRandom } from "../lib/visual";

// Real cover if the track has one. Otherwise a generated cover that draws the track's own stems
// as coloured bars (one bar per stem, in the channel colours). Bar lengths are decorative and
// come from the track id, so the same track always gets the same cover.
export default function CoverArt({ track, className = "" }) {
  const [brokenUrl, setBrokenUrl] = useState(null);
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
  const rand = seededRandom(hashString(String(track._id)));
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
      <rect width="100" height="100" fill="#1f3345" />
      {Array.from({ length: count }, (_, i) => {
        const len = 34 + rand() * 42; // 34..76
        return (
          <rect key={i} x="12" y={y0 + i * (barH + gap)} width={len} height={barH} rx={barH / 2} fill={STEM_COLORS[i]} />
        );
      })}
    </svg>
  );
}
