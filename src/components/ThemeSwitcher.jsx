import { setThemePreference, useThemePreference } from "../hooks/useChristmasSeason";

export default function ThemeSwitcher() {
  const preference = useThemePreference();
  return (
    <label className="inline-flex shrink-0 items-center gap-2 text-xs text-paper/80">
      <span className="sr-only sm:not-sr-only">Theme</span>
      <select
        value={preference}
        onChange={(event) => setThemePreference(event.target.value)}
        className="theme-select min-h-8 max-w-36 rounded-sm border border-paper/40 bg-ink px-2 text-xs text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
      >
        <option value="dark">☾ Dark</option>
        <option value="light">☀ Light</option>
        <option value="seasonal">❄ Seasonal</option>
      </select>
    </label>
  );
}
