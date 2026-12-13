import { useId, useLayoutEffect, useRef, useState } from 'react';
import { chartModel, comparison, number, shortDate } from '../../lib/insights';

export default function ListeningChart({ daily, metric }) {
  const id=useId(),box=useRef(null),targets=useRef([]),[width,setWidth]=useState(700),[active,setActive]=useState(null);
  useLayoutEffect(()=>{const observer=new ResizeObserver(entries=>setWidth(Math.max(240,Math.round(entries[0].contentRect.width))));observer.observe(box.current);return()=>observer.disconnect();},[]);
  const model=chartModel(daily,metric,width),selected=Math.min(active??daily.length-1,daily.length-1),point=model.points[selected];
  const label=metric==='listeners'?'listeners':'listens';
  const indexes=width<500?[0,Math.floor((daily.length-1)/2),daily.length-1]:daily.length<=7?daily.map((_,i)=>i):[0,7,14,21,daily.length-1];
  function move(event,index){const delta=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:0;if(!delta)return;event.preventDefault();const next=Math.max(0,Math.min(daily.length-1,index+delta));setActive(next);targets.current[next]?.focus();}
  return <div className="listening-chart" ref={box}>
    <div className="listening-chart-readout" aria-live="polite">{point&&<><span>{shortDate(point.day)}</span><strong>{number(point.current)} {label}</strong><span className="insight-change" data-direction={point.current>=point.previous?'up':'down'}>{comparison(point.current,point.previous)}</span><span className="listening-chart-prior">{number(point.previous)} on {shortDate(point.previousDay??point.day)}</span></>}</div>
    <div className="listening-chart-legend"><span><i/>Selected period</span><span><i/>Previous period</span></div>
    <svg viewBox={'0 0 '+width+' 260'} role="group" aria-label={'Daily '+label+' compared with the previous period. Use arrow keys to select a day.'}>
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".18"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      {model.ticks.map(tick=><g key={tick.value}><line x1={model.left} x2={model.right} y1={tick.y} y2={tick.y} className="insight-gridline"/><text x={model.left-10} y={tick.y+4} textAnchor="end" className="listening-axis">{number(tick.value)}</text></g>)}
      {model.points.length>0&&<><polygon points={model.left+','+model.base+' '+model.currentLine+' '+model.right+','+model.base} fill={'url(#'+id+')'}/><polyline points={model.previousLine} className="listening-previous-line"/><polyline points={model.currentLine} className="listening-current-line"/>
        {point&&<line x1={point.x} x2={point.x} y1="20" y2={model.base} className="listening-cursor"/>}
        {model.points.map((p,i)=><g key={p.day}><circle cx={p.x} cy={p.y} r={i===selected?5:3} fill="currentColor"/>
          <rect ref={el=>{targets.current[i]=el;}} x={Math.max(model.left,p.x-(model.right-model.left)/Math.max(1,daily.length-1)/2)} y="20" width={Math.min(model.right,p.x+(model.right-model.left)/Math.max(1,daily.length-1)/2)-Math.max(model.left,p.x-(model.right-model.left)/Math.max(1,daily.length-1)/2)} height={model.base-20} fill="transparent" role="button" tabIndex={i===selected?0:-1} aria-label={p.day+': '+p.current+' '+label+', previous '+p.previous} onFocus={()=>setActive(i)} onPointerEnter={()=>setActive(i)} onPointerDown={()=>setActive(i)} onKeyDown={event=>move(event,i)} />
        </g>)}</>}
      {[...new Set(indexes)].filter(i=>model.points[i]).map(i=><text key={i} x={model.points[i].x} y="250" textAnchor={i===0?'start':i===daily.length-1?'end':'middle'} className="listening-axis">{shortDate(daily[i].day)}</text>)}
    </svg>
    <details className="listening-daily-data"><summary>Daily data</summary><div className="listening-data-scroll"><table><caption className="sr-only">Daily {label} and previous-period values</caption><thead><tr><th scope="col">Date</th><th scope="col">{metric==='listeners'?'Listeners':'Listens'}</th><th scope="col">Previous date</th><th scope="col">Previous</th></tr></thead><tbody>{model.points.map(p=><tr key={p.day}><th scope="row">{p.day}</th><td>{number(p.current)}</td><td>{p.previousDay??'--'}</td><td>{number(p.previous)}</td></tr>)}</tbody></table></div></details>
  </div>;
}
