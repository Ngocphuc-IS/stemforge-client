// Lucian UX/UI Prompt #350 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#350
import { useEffect, useId, useRef } from "react";
import "./form-effects.css";
export default function VisibilityField({ value, onChange, disabled=false }) {
 const id=useId(),shackle=useRef(null),keyhole=useRef(null),body=useRef(null),previous=useRef(value);
 useEffect(()=>{
  const before=previous.current;previous.current=value;
  if(before===value||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const animations=[],play=(el,frames,options)=>{if(el?.animate)animations.push(el.animate(frames,options));};
  if(value){
   play(keyhole.current,[{transform:"none"},{transform:"rotate(-90deg)"}],{duration:220,easing:"cubic-bezier(.4,0,.2,1)"});
   play(shackle.current,[{transform:"none"},{transform:"translateY(-19px)",offset:.55},{transform:"translateY(-15px)"}],{duration:480,delay:200,easing:"cubic-bezier(.2,.9,.3,1)",fill:"backwards"});
   play(body.current,[{transform:"none"},{transform:"translateY(2px) scale(1.02,.97)",offset:.3},{transform:"none"}],{duration:360,delay:200});
  }else{
   play(shackle.current,[{transform:"translateY(-15px)"},{transform:"translateY(-21px)",offset:.25},{transform:"translateY(1.5px)",offset:.75},{transform:"none"}],{duration:440,easing:"cubic-bezier(.5,0,.4,1)"});
   play(keyhole.current,[{transform:"rotate(-90deg)"},{transform:"none"}],{duration:220,delay:380,fill:"backwards"});
   play(body.current,[{transform:"none"},{transform:"translateY(2px) scale(1.04,.94)",offset:.78},{transform:"none"}],{duration:560});
  }
  return()=>animations.forEach(a=>a.cancel());
 },[value]);
 return <div className="u-form u350" data-public={value}>
  <button type="button" role="switch" aria-checked={value} aria-label="Public Track" aria-describedby={id} disabled={disabled} onClick={()=>onChange(!value)}>
   <svg className="u350-lock" viewBox="0 0 96 112" aria-hidden="true"><path ref={shackle} className="u350-sh" d="M28 70V40a20 20 0 0 1 40 0V60"/><g ref={body} className="u350-body"><rect x="12" y="52" width="72" height="56" rx="16"/><g ref={keyhole} className="u350-key"><circle cx="48" cy="76" r="7"/><rect x="45" y="78" width="6" height="13" rx="3"/></g></g></svg>
   <span className="u350-text"><strong>{value?"Public":"Private"}</strong><span id={id}>{value?"Anyone can discover and listen.":"Only you can view this Track on StemForge."}</span></span>
   <span className="u350-switch" aria-hidden="true"><i/></span>
  </button>
  <p>Applies when you create or save the Track.</p>
 </div>;
}
