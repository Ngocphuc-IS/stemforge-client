import { useSyncExternalStore } from "react";

const STORAGE_KEY = "stemforge.appearance";
const choices = new Set(["studio", "auto", "standard", "christmas"]);
const listeners = new Set();
const seasonalChristmas = new Date().getMonth() === 11;

function readPreference() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return choices.has(value) ? value : "studio";
  } catch {
    return "studio";
  }
}

// Keep the selection usable for this page even when storage is unavailable.
let preference = readPreference();
function syncDocumentAppearance() {
  const active = preference === "auto" ? seasonalChristmas ? "christmas" : "standard" : preference;
  document.documentElement.dataset.appearance = active;
  document.documentElement.style.colorScheme = active === "studio" ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = active === "studio" ? "#101513" : "#1f3345";
}
const getSnapshot = () => preference;
const getServerSnapshot = () => "studio";

function notify() {
  for (const listener of listeners) listener();
}

function onStorage(event) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  preference = readPreference();
  syncDocumentAppearance();
  notify();
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function setThemePreference(value) {
  if (!choices.has(value)) throw new Error("Unsupported appearance preference");
  preference = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // A blocked storage API must not prevent a visual preference change.
  }
  syncDocumentAppearance();
  notify();
}

export function useThemePreference() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useChristmasSeason() {
  const selected = useThemePreference();
  return selected === "christmas" || (selected === "auto" && seasonalChristmas);
}

export function useAppearance() {
  const selected = useThemePreference();
  if (selected === "auto") return seasonalChristmas ? "christmas" : "standard";
  return selected;
}
