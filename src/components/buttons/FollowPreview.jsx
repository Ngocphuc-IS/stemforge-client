// Lucian UX/UI Prompt #006 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#006
import { useRef, useState } from "react";
import "./button-effects.css";
// Deliberately local-only. No follow endpoint, notification promise or persistent count.
export default function FollowPreview({ signedIn, loginUrl }) {
  const [on,setOn]=useState(false), [ink,setInk]=useState(null), ref=useRef(null);
  function follow(event) {
    const r=ref.current.getBoundingClientRect(), px=event.detail?event.clientX-r.left:r.width/2,py=event.detail?event.clientY-r.top:r.height/2;
    setInk({key:performance.now(),x:px,y:py,scale:Math.hypot(Math.max(px,r.width-px),Math.max(py,r.height-py))/10+.4});setOn(v=>!v);
  }
  return <div className="u-buttons u006" data-on={on}>
    <div className="u006-count"><span key={String(on)} className="u006-roll">{(1284+(on?1:0)).toLocaleString("en-US")}</span> followers <span className="u006-demo">Local preview - not saved</span></div>
    {signedIn?<button ref={ref} type="button" className="u006-btn" aria-pressed={on} onClick={follow}>
      {ink && <span key={ink.key} className="u006-ink" style={{left:ink.x,top:ink.y,"--s":ink.scale}} onAnimationEnd={()=>setInk(null)} aria-hidden="true"/>}
      <span className="u006-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M2 22v-3a7 7 0 0 1 14 0v3"/>{on?<path d="m16 11 3 3 4-6"/>:<path d="M19 8v8m-4-4h8"/>}</svg>{on?"Following":"Follow"}</span>
    </button>:<a className="u006-btn u006-label" href={loginUrl}>Log in to follow</a>}
    <span className="sr-only" role="status">{on?"Following in local preview only":""}</span>
  </div>;
}
