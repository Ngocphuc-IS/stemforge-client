// Lucian UX/UI Prompt #470 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#470
import { useRef } from "react";
import { createPortal } from "react-dom";
import "./button-effects.css";
export function DeleteMixButton({ title, disabled, onClick }) {
  return <button type="button" className="u-buttons u470-delete" disabled={disabled} onClick={onClick} aria-label={`Delete ${title}`}>
    <svg viewBox="0 0 18 18" aria-hidden="true"><path className="lid" d="M2.5 4.5h13M7 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5"/><path d="M4 6.5l.8 8.2a1.5 1.5 0 0 0 1.5 1.3h5.4a1.5 1.5 0 0 0 1.5-1.3L14 6.5M7.5 9v4M10.5 9v4"/></svg>Delete
  </button>;
}
export default function UndoDelete({ operation, onRestored }) {
  const {pending,pause,undo}=operation,ref=useRef(null);
  if(!pending)return null;
  const waiting=pending.phase === "waiting";
  return createPortal(<aside className="u-buttons u470" aria-label="Pending mix deletion" onPointerEnter={()=>pause("hover",true)} onPointerLeave={()=>pause("hover",false)}
    onFocusCapture={()=>pause("focus",true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))pause("focus",false);}} ref={ref}>
    <div className="u470-copy"><strong>{pending.item.title}</strong><span>{waiting?"Delete pending - leaving cancels":"Deleting..."}</span></div>
    <button type="button" className="u470-undo" disabled={!waiting} onClick={()=>{const keyboard=ref.current?.contains(document.activeElement);const mix=undo();onRestored(mix);if(keyboard)requestAnimationFrame(()=>(document.getElementById("mix-"+mix?._id)?.querySelector("button") ?? document.querySelector("#main h1"))?.focus());}}>
      <span className="u470-ring" aria-hidden="true"><svg viewBox="0 0 24 24"><circle className="bg" cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="10" strokeDasharray="62.832" strokeDashoffset={62.832*(1-pending.left/5000)}/></svg><b>{Math.max(1,Math.ceil(pending.left/1000))}</b></span>Undo <svg className="u470-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 3.5-2.5 2.5 2.5 2.5M2.5 6h7a4 4 0 0 1 0 8H7"/></svg>
    </button>
    <span className="sr-only" role="status">{waiting?`${pending.item.title} will be deleted. Undo is available for five seconds.`:"Deleting mix"}</span>
  </aside>,document.querySelector(".stemforge-app") ?? document.body);
}
