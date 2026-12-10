export const REEL_INTRO = -1;

// One initial scroll step is reserved for the empty center before Track zero.
export function reelProgress(scrollOffset, step, count) {
  if (count < 1 || !(step > 0)) return REEL_INTRO;
  const raw = scrollOffset / step - 1;
  // Browser scroll positions round fractional viewport steps to whole pixels.
  const nearest = Math.round(raw) || 0;
  const position = Math.abs((raw - nearest) * step) <= .500001 ? nearest : raw;
  return Math.min(count - 1, Math.max(REEL_INTRO, position));
}
export function selectedRecord(progress) {
  return progress < 0 ? REEL_INTRO : Math.round(progress);
}
export function reelScrollOffset(index, step) {
  return (index + 1) * step;
}
