// Lucian UX/UI Prompt #219 / MIT License (c) 2026 Seokwoooo / https://lucianlabs.dev/uxui-prompt/#219
import { useEffect, useId, useRef, useState } from "react";
import { setThemePreference, useThemePreference } from "../hooks/useChristmasSeason";
import { flushSync } from "react-dom";
import { revealTheme } from "../lib/themeReveal";
import "./theme-reveal.css";
import StudioIcon from "./StudioIcon";

const themes = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "seasonal", label: "Seasonal" },
];

export default function ThemeSwitcher() {
  const preference = useThemePreference();
  const current = themes.find(theme => theme.value === preference) ?? themes[0];
  const id = useId();
  const picker = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const transitioning = useRef(false);

  useEffect(() => {
    if (!open) return;
    const root = picker.current;
    root.querySelector('.theme-option[aria-pressed="true"]')?.focus();
    function onPointerDown(event) {
      if (!root.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function closeAndFocus() {
    setOpen(false);
    trigger.current?.focus();
  }

  async function chooseTheme(value) {
    if (transitioning.current) return;
    closeAndFocus();
    if (value === preference) return;
    const bounds=trigger.current.getBoundingClientRect();
    transitioning.current=true;
    try { await revealTheme(()=>flushSync(()=>setThemePreference(value)),{x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2}); }
    finally { transitioning.current=false; }
  }

  function onKeyDown(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeAndFocus();
      return;
    }
    const delta = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    const isBoundary = event.key === "Home" || event.key === "End";
    if (!delta && !isBoundary) return;
    if (!open && isBoundary) return;
    event.preventDefault();
    if (!open) { setOpen(true); return; }
    const options = [...picker.current.querySelectorAll(".theme-option")];
    const active = options.indexOf(document.activeElement);
    const index = isBoundary
      ? event.key === "Home" ? 0 : options.length - 1
      : (active + delta + options.length) % options.length;
    options[index]?.focus();
  }

  return (
    <div className="theme-picker u219" ref={picker} onKeyDown={onKeyDown}
      onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={trigger} className="theme-trigger" aria-label={'Theme: ' + current.label}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
        <span className="u219-current-icon" key={current.value}><StudioIcon name={current.value} /></span>
        <span>{current.label}</span>
        <StudioIcon name="chevron" className="theme-chevron" />
      </button>
      <div className="theme-options" id={id} role="group" aria-label="Choose theme" hidden={!open}>
        {themes.map(({ value, label }) => (
          <button type="button" key={value} className="theme-option" aria-pressed={preference === value}
            onClick={() => { void chooseTheme(value); }}>
            <StudioIcon name={value} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
