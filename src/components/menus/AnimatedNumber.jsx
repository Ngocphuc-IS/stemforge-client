import {useLayoutEffect,useRef} from "react";
import {number} from "../../lib/insights";
// History belongs to the current Insights/session, surviving loading boundaries only.
export default function AnimatedNumber({value,history,metricKey}){
 const node=useRef(null);
 useLayoutEffect(()=>{const to=Number(value)||0,from=history.current.get(metricKey)??0;let raf;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||from===to){history.current.set(metricKey,to);return;}
  node.current.textContent=number(from);const start=performance.now();
  function frame(now){const p=Math.min(1,(now-start)/650),shown=Math.round(from+(to-from)*(1-(1-p)**4));history.current.set(metricKey,shown);if(node.current)node.current.textContent=number(shown);if(p<1)raf=requestAnimationFrame(frame);}
  raf=requestAnimationFrame(frame);return()=>cancelAnimationFrame(raf);
 },[value,history,metricKey]);
 return <><span ref={node} aria-hidden="true">{number(value)}</span><span className="sr-only">{number(value)}</span></>;
}
