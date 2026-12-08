import { useSyncExternalStore } from "react";

const STORAGE_KEY = "stemforge.appearance";
const choices = new Set(["auto", "standard", "christmas"]);
const listeners = new Set();
const seasonalChristmas = new Date().getMonth() === 11;

function readPreference() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return choices.has(value) ? value : "auto";
  } catch {
    return "auto";
  }
}

// Keep the selection usable for this page even when storage is unavailable.
let preference = readPreference();
const getSnapshot = () => preference;
const getServerSnapshot = () => "auto";

function notify() {
  for (const listener of listeners) listener();
}

function onStorage(event) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  preference = readPreference();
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
  notify();
}

export function useThemePreference() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useChristmasSeason() {
  const selected = useThemePreference();
  return selected === "christmas" || (selected === "auto" && seasonalChristmas);
}
