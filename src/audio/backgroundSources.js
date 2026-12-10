// User-supplied MP3s; load only the selected theme, at a fixed background level.
export const backgroundSources = {
  dark: { url: new URL("../assets/background/dark.mp3", import.meta.url).href, volume: 0.08 },
  light: { url: new URL("../assets/background/light.mp3", import.meta.url).href, volume: 0.08 },
  seasonal: { url: new URL("../assets/background/seasonal.mp3", import.meta.url).href, volume: 0.11 },
};
