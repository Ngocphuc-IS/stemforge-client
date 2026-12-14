// Lucian UX/UI Prompt #226 / MIT License (c) 2026 Seokwoooo / https://lucianlabs.dev/uxui-prompt/#226
import { useEffect, useRef } from 'react';
import { useAppearance } from '../hooks/useChristmasSeason';
import { advanceBeams, spawnBeam, gridOffset } from '../lib/gridBeams';
import './grid-beam-background.css';
export default function GridBeamBackground({route,home}) {
  const root=useRef(null),canvas=useRef(null),appearance=useAppearance();
  useEffect(()=>{
    const element=root.current,cv=canvas.current,ctx=cv.getContext('2d');if(!ctx)return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let width=0,height=0,beams=[],raf=0,last=0,accumulator=0,alive=true,motionTime=0,shift=0;
    const colors=[1,2,3].map(n=>getComputedStyle(element).getPropertyValue('--u226-beam-'+n).trim());
    function draw(){
      ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(shift,shift);
      for(const b of beams){
        const x0=b.vertical?b.line:b.position-b.direction*b.length,y0=b.vertical?b.position-b.direction*b.length:b.line;
        const x1=b.vertical?b.line:b.position,y1=b.vertical?b.position:b.line,color=colors[b.color];
        const gradient=ctx.createLinearGradient(x0,y0,x1,y1);gradient.addColorStop(0,'rgba('+color+',0)');gradient.addColorStop(1,'rgba('+color+',.95)');
        ctx.strokeStyle=gradient;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x0+.5,y0+.5);ctx.lineTo(x1+.5,y1+.5);ctx.stroke();
        ctx.fillStyle='rgba('+color+',1)';ctx.shadowColor='rgba('+color+',1)';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x1+.5,y1+.5,1.8,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
      }
      ctx.restore();
    }
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0;element.dataset.running='false';}
    function frame(now){
      raf=0;if(!alive||document.hidden||motion.matches)return;
      const elapsed=(now-last)/1000;if(elapsed<1/30){raf=requestAnimationFrame(frame);return;}last=now;
      const dt=Math.min(.05,Math.max(0,elapsed));accumulator+=dt;motionTime+=dt;shift=gridOffset(motionTime);element.style.setProperty('--u226-shift',shift.toFixed(3)+'px');
      if(accumulator>.42&&beams.length<(width<600?4:9)){accumulator=0;beams.push(spawnBeam(width,height));}
      beams=advanceBeams(beams,dt,width,height);draw();raf=requestAnimationFrame(frame);
    }
    function run(){if(alive&&!raf&&!document.hidden&&!motion.matches){last=performance.now();element.dataset.running='true';raf=requestAnimationFrame(frame);}}
    function resize(){
      stop();const bounds=element.getBoundingClientRect();width=Math.max(1,bounds.width);height=Math.max(1,bounds.height);
      const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
      beams=[];if(!motion.matches)for(let i=0;i<4;i++){const b=spawnBeam(width,height);b.position=(b.vertical?height:width)*(.2+i*.18);beams.push(b);}draw();run();
    }
    function visibility(){if(document.hidden)stop();else run();}
    function preference(){stop();beams=[];shift=0;motionTime=0;element.style.setProperty('--u226-shift','0px');draw();element.dataset.reduced=String(motion.matches);if(!motion.matches)run();}
    let pointerFrame=0;
    function pointer(event){if(event.pointerType==='touch'||motion.matches)return;const{x,y}=event;if(pointerFrame)cancelAnimationFrame(pointerFrame);pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;if(alive){element.style.setProperty('--mx',x+'px');element.style.setProperty('--my',y+'px');}});}
    function leave(event){if(event.relatedTarget)return;element.style.setProperty('--mx','-200px');element.style.setProperty('--my','-200px');}
    element.style.setProperty('--u226-shift','0px');
    const observer=new ResizeObserver(resize);observer.observe(element);resize();element.dataset.reduced=String(motion.matches);
    motion.addEventListener('change',preference);document.addEventListener('visibilitychange',visibility);window.addEventListener('pointermove',pointer,{passive:true});window.addEventListener('pointerout',leave,{passive:true});
    return()=>{alive=false;stop();if(pointerFrame)cancelAnimationFrame(pointerFrame);observer.disconnect();motion.removeEventListener('change',preference);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pointermove',pointer);window.removeEventListener('pointerout',leave);};
  },[appearance]);
  return <div className="u226-background" ref={root} aria-hidden="true" style={{'--u226-strength':home||route==='studio-explore'?1:route==='detail'?.65:.8}}><div className="u226-gd"/><div className="u226-gl"/><canvas className="u226-cv" ref={canvas}/><div className="u226-glow"/></div>;
}
