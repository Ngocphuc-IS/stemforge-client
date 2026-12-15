// Lucian UX/UI Prompt #435 - MIT (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#435
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../auth/useAuth";
import { feedbackStore } from "../lib/feedbackStore";
function Toast({ item, index, paused }) {
  const [remaining, setRemaining] = useState(4500), start = useRef(null), node = useRef(null);
  useEffect(() => {
    if (paused || item.copyLink) return;
    let previous = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(), elapsed = now - previous; previous = now;
      if (!node.current?.contains(document.activeElement)) setRemaining(value => Math.max(0, value - elapsed));
    }, 50);
    return () => clearInterval(timer);
  }, [paused, item.copyLink]);
  useEffect(() => { if (remaining <= 0) feedbackStore.dismiss(item.id); }, [remaining, item.id]);
  return <article ref={node} className="u435-toast" onKeyDown={e => { if(e.key==='Escape'){e.stopPropagation();feedbackStore.dismiss(item.id);} }} onFocus={() => feedbackStore.protect(item.id,true)} onBlur={e => { if(!e.currentTarget.contains(e.relatedTarget))feedbackStore.protect(item.id,false); }} style={{ '--toast-index': index }}
    onPointerDown={e => { if (e.target.closest('button,input,a')) return; start.current = e.clientX; }}
    onPointerUp={e => { if (start.current !== null && Math.abs(e.clientX - start.current) > 80) feedbackStore.dismiss(item.id); start.current = null; }}
    onPointerCancel={() => { start.current = null; }}>
    <span className="u435-check" data-tone={item.tone??(item.copyLink?'info':'success')} aria-hidden="true"><svg viewBox="0 0 24 24">{item.tone==='error'?<path d="m7 7 10 10M7 17 17 7"/>:item.copyLink?<path d="M12 10v7m0-11v1"/>:<path d="m5 12 4 4 10-10"/>}</svg></span>
    <div className="u435-copy"><p>{item.message}</p>{item.href && <a href={item.href}>My mixes</a>}
      {item.copyLink && <input aria-label="Mix link" readOnly value={item.copyLink} onFocus={e => e.currentTarget.select()}/>}</div>
    <button type="button" aria-label="Dismiss notification" onClick={() => feedbackStore.dismiss(item.id)}>×</button>
    {!item.copyLink && <span aria-hidden="true" className="u435-life" style={{transform:`scaleX(${remaining/4500})`}}/>}
  </article>;
}
export default function FeedbackHost() {
  const { epoch } = useAuth(), items = useSyncExternalStore(feedbackStore.subscribe, feedbackStore.getSnapshot);
  const [hover, setHover] = useState(false), [focused, setFocused] = useState(false);
  useLayoutEffect(() => feedbackStore.setScope(epoch), [epoch]);
  return createPortal(<section className={'u435-host '+(hover||focused?'u435-spread':'')} aria-label="Notifications"
    onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setFocused(true)}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    onKeyDown={e => { if (e.key === 'Escape' && items.length) { e.stopPropagation(); feedbackStore.dismiss(items.at(-1).id); } }}>
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{items.at(-1)?.message}</div>
    {items.map((item,index) => <Toast key={item.id} item={item} index={items.length-1-index} paused={hover||focused}/>)}</section>, document.querySelector('.stemforge-app') ?? document.body);
}
