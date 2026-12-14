import {baselinePlot,easeChart,plotGeometry,plotPoints,preparePlotMorph,plotMorphFrame} from "../../lib/chartTransition";
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { chartModel, comparison, number, shortDate } from '../../lib/insights';

export default function ListeningChart({ daily, metric }) {
  const id=useId(),box=useRef(null),targets=useRef([]),lines=useRef({}),displayed=useRef(null),[width,setWidth]=useState(700),[active,setActive]=useState(null);
  useLayoutEffect(()=>{const observer=new ResizeObserver(entries=>setWidth(Math.max(240,Math.round(entries[0].contentRect.width))));observer.observe(box.current);return()=>observer.disconnect();},[]);
  const model=chartModel(daily,metric,width),activeIndex=daily.findIndex(row=>row.day===active),selected=activeIndex>=0?activeIndex:daily.length-1,point=model.points[selected];
  useLayoutEffect(()=>{
    const root=box.current,target=plotGeometry(chartModel(daily,metric,width)),media=matchMedia('(prefers-reduced-motion: reduce)');let raf;
    const paint=plot=>{displayed.current=plot;lines.current.current?.setAttribute('points',plotPoints(plot.current));lines.current.previous?.setAttribute('points',plotPoints(plot.previous));lines.current.area?.setAttribute('points',`${plot.left},${plot.base} ${plotPoints(plot.current)} ${plot.right},${plot.base}`);const last=plot.current.at(-1);if(last){lines.current.tip?.setAttribute('cx',last.x);lines.current.tip?.setAttribute('cy',last.y);}};
    const finish=()=>{cancelAnimationFrame(raf);paint(target);root.dataset.morphing='false';};
    if(media.matches||root.contains(document.activeElement)){finish();return;}
    const plan=preparePlotMorph(displayed.current??baselinePlot(target),target),start=performance.now();paint(plan.original);root.dataset.morphing='true';
    const frame=now=>{const p=Math.min(1,(now-start)/750);paint(plotMorphFrame(plan,easeChart(p)));if(p<1)raf=requestAnimationFrame(frame);else root.dataset.morphing='false';};
    raf=requestAnimationFrame(frame);const preference=()=>{if(media.matches)finish();};media.addEventListener('change',preference);
    return()=>{cancelAnimationFrame(raf);root.dataset.morphing='false';media.removeEventListener('change',preference);};
  },[daily,metric,width]);
  const label=metric==='listeners'?'listeners':'listens';
  const indexes=width<500?[0,Math.floor((daily.length-1)/2),daily.length-1]:daily.length<=7?daily.map((_,i)=>i):[0,7,14,21,daily.length-1];
  function move(event,index){const delta=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:0;if(!delta)return;event.preventDefault();const next=Math.max(0,Math.min(daily.length-1,index+delta));setActive(daily[next].day);targets.current[next]?.focus();}
  return <div className="listening-chart" ref={box}>
    <div className="listening-chart-readout" aria-live="polite">{point&&<><span>{shortDate(point.day)}</span><strong>{number(point.current)} {label}</strong><span className="insight-change" data-direction={point.current>=point.previous?'up':'down'}>{comparison(point.current,point.previous)}</span><span className="listening-chart-prior">{number(point.previous)} on {shortDate(point.previousDay??point.day)}</span></>}</div>
    <div className="listening-chart-legend"><span><i/>Selected period</span><span><i/>Previous period</span></div>
    <svg viewBox={'0 0 '+width+' 260'} role="group" aria-label={'Daily '+label+' compared with the previous period. Use arrow keys to select a day.'}>
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".18"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      {model.ticks.map(tick=><g key={tick.value}><line x1={model.left} x2={model.right} y1={tick.y} y2={tick.y} className="insight-gridline"/><text x={model.left-10} y={tick.y+4} textAnchor="end" className="listening-axis">{number(tick.value)}</text></g>)}
      {model.points.length>0&&<><polygon ref={el=>{lines.current.area=el;}} points={model.left+','+model.base+' '+model.currentLine+' '+model.right+','+model.base} fill={'url(#'+id+')'}/><polyline ref={el=>{lines.current.previous=el;}} points={model.previousLine} className="listening-previous-line"/><polyline ref={el=>{lines.current.current=el;}} points={model.currentLine} className="listening-current-line"/>
        <circle ref={el=>{lines.current.tip=el;}} className="listening-morph-tip" r="5" fill="currentColor" aria-hidden="true"/>
        <g className="listening-point-layer">{point&&<line x1={point.x} x2={point.x} y1="20" y2={model.base} className="listening-cursor"/>}
        {model.points.map((p,i)=><g key={p.day}><circle cx={p.x} cy={p.y} r={i===selected?5:3} fill="currentColor"/>
          <rect ref={el=>{targets.current[i]=el;}} x={Math.max(model.left,p.x-(model.right-model.left)/Math.max(1,daily.length-1)/2)} y="20" width={Math.min(model.right,p.x+(model.right-model.left)/Math.max(1,daily.length-1)/2)-Math.max(model.left,p.x-(model.right-model.left)/Math.max(1,daily.length-1)/2)} height={model.base-20} fill="transparent" role="button" tabIndex={i===selected?0:-1} aria-label={p.day+': '+p.current+' '+label+', previous '+p.previous} onFocus={()=>setActive(p.day)} onPointerEnter={()=>setActive(p.day)} onPointerDown={()=>setActive(p.day)} onKeyDown={event=>move(event,i)} />
        </g>)}</g></>}
      {[...new Set(indexes)].filter(i=>model.points[i]).map(i=><text key={i} x={model.points[i].x} y="250" textAnchor={i===0?'start':i===daily.length-1?'end':'middle'} className="listening-axis">{shortDate(daily[i].day)}</text>)}
    </svg>
    <details className="listening-daily-data"><summary>Daily data</summary><div className="listening-data-scroll"><table><caption className="sr-only">Daily {label} and previous-period values</caption><thead><tr><th scope="col">Date</th><th scope="col">{metric==='listeners'?'Listeners':'Listens'}</th><th scope="col">Previous date</th><th scope="col">Previous</th></tr></thead><tbody>{model.points.map(p=><tr key={p.day}><th scope="row">{p.day}</th><td>{number(p.current)}</td><td>{p.previousDay??'--'}</td><td>{number(p.previous)}</td></tr>)}</tbody></table></div></details>
  </div>;
}
