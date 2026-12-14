import { useSyncExternalStore } from "react";

const STORAGE_KEY = "stemforge.appearance";
const choices = new Set(["dark", "light", "seasonal"]);
const legacy = new Map([["studio", "dark"], ["standard", "light"], ["auto", "seasonal"], ["christmas", "seasonal"]]);
const listeners = new Set();

function resolveAppearance(selected) {
  return selected === "seasonal" ? (new Date().getMonth() === 11 ? "christmas" : "light") : selected;
}

function readPreference() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return choices.has(value) ? value : legacy.get(value) ?? "light";
  } catch {
    return "light";
  }
}

// Keep the selection usable for this page even when storage is unavailable.
let preference = readPreference();
function syncDocumentAppearance() {
  const active = resolveAppearance(preference);
  document.documentElement.dataset.appearance = active;
  document.documentElement.style.colorScheme = active === "dark" ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = active === "dark" ? "#0b0c10" : active === "light" ? "#f2f6fa" : "#1f3345";
}
const getSnapshot = () => preference;
const getServerSnapshot = () => "light";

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

export function useAppearance() {
  return resolveAppearance(useThemePreference());
}
