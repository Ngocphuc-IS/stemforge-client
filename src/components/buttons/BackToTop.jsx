// Lucian UX/UI Prompt #450 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#450
import { useEffect, useRef, useState } from "react";
import "./button-effects.css";
export default function BackToTop() {
  const ref = useRef(null), [visible,setVisible] = useState(false);
  useEffect(() => {
    let frame=0;
    const update=()=>{frame=0;const max=document.documentElement.scrollHeight-innerHeight;ref.current?.style.setProperty("--p",String(max>0?Math.min(1,Math.max(0,scrollY/max)):0));setVisible(scrollY>300);};
    const scroll=()=>{if(!frame)frame=requestAnimationFrame(update);};
    const observer=new ResizeObserver(scroll);observer.observe(document.body);
    addEventListener("scroll",scroll,{passive:true});addEventListener("resize",scroll);update();
    return()=>{cancelAnimationFrame(frame);observer.disconnect();removeEventListener("scroll",scroll);removeEventListener("resize",scroll);};
  },[]);
  function top() {
    const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.animate(reduce?[]:[{transform:"translateY(0)"},{transform:"translateY(-8px)",offset:.45},{transform:"translateY(0)"}],{duration:reduce?0:700});
    document.getElementById("main")?.focus({preventScroll:true});
    scrollTo({top:0,behavior:reduce?"instant":"smooth"});
  }
  return <div className="u-buttons u450"><button ref={ref} type="button" className="u450-top" aria-label="Back to top" data-visible={visible} tabIndex={visible?0:-1} inert={!visible?true:undefined} onClick={top}>
    <svg className="rg" viewBox="0 0 44 44" aria-hidden="true"><circle className="tr" cx="22" cy="22" r="19.5"/><circle className="pr" cx="22" cy="22" r="19.5"/></svg>
    <svg className="ar" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14.5V4M4.5 8 9 3.5 13.5 8"/></svg>
  </button></div>;
}
