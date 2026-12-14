// Lucian UX/UI Prompt #001 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#001
import { useRef } from "react";
import "./button-effects.css";
export default function LiquidButton({ children, state = "idle", successLabel = "Saved", disabled, className = "", type = "button", ...props }) {
  const ref = useRef(null), busy = state === "loading";
  function move(event) {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const r = event.currentTarget.getBoundingClientRect(), dx = event.clientX-r.left-r.width/2, dy=event.clientY-r.top-r.height/2;
    const pull = Math.max(0,1-Math.hypot(dx,dy)/190);
    ref.current.style.setProperty("--pull-x", `${(dx*.18*pull).toFixed(1)}px`);
    ref.current.style.setProperty("--pull-y", `${(dy*.18*pull).toFixed(1)}px`);
    ref.current.style.setProperty("--mx", `${(event.clientX-r.left)/r.width*100}%`);
    ref.current.style.setProperty("--my", `${(event.clientY-r.top)/r.height*100}%`);
  }
  return <span className={`u-buttons u001 ${className}`} data-state={state} ref={ref}>
    <button {...props} type={type} disabled={disabled || busy} aria-busy={busy || undefined} onPointerMove={move}
      onPointerLeave={() => { ref.current?.style.setProperty("--pull-x","0px");ref.current?.style.setProperty("--pull-y","0px"); }} className="u001-btn">
      <span className="u001-shape" aria-hidden="true"><i className="u001-sheen" /></span>
      <span className="u001-txt">{children}</span>
      {busy && <span className="u001-spin" aria-hidden="true" />}
      {state === "success" && <span className="u001-done" aria-hidden="true"><b><svg viewBox="0 0 16 16"><path d="m3.5 8.4 3 3 6-6.4"/></svg></b>{successLabel}</span>}
    </button>
    <span className="sr-only" role="status">{busy ? "Working" : state === "success" ? successLabel : ""}</span>
  </span>;
}
