// Lucian UX/UI Prompt #047 - MIT License (c) 2026 Seokwoooo.
// Interpolate decorative SVG geometry only. Counts, labels and CSV use the accepted response.
const clamp=p=>Math.max(0,Math.min(1,p));
export const easeChart=p=>1-(1-clamp(p))**4;
export function plotGeometry(model){return {left:model.left,right:model.right,base:model.base,current:model.points.map(p=>({x:p.x,y:p.y})),previous:model.points.map(p=>({x:p.x,y:p.previousY}))};}
export function baselinePlot(plot){return {...plot,current:plot.current.map(p=>({...p,y:plot.base})),previous:plot.previous.map(p=>({...p,y:plot.base}))};}
export const plotPoints=points=>points.map(p=>`${p.x},${p.y}`).join(' ');
function fraction(plot,x){return (x-plot.left)/Math.max(1,plot.right-plot.left);}
function sample(plot,points,t){if(!points.length)return plot.base;if(points.length===1)return points[0].y;const x=plot.left+t*(plot.right-plot.left);let i=1;while(i<points.length&&points[i].x<x)i++;const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i)];const p=b.x===a.x?0:clamp((x-a.x)/(b.x-a.x));return a.y+(b.y-a.y)*p;}
export function preparePlotMorph(from,to){
 const positions=[0,1];for(const plot of[from,to])for(const points of[plot.current,plot.previous])for(const p of points)positions.push(Number(clamp(fraction(plot,p.x)).toFixed(12)));
 const grid=[...new Set(positions)].sort((a,b)=>a-b);
 const mesh=plot=>({...plot,current:grid.map(t=>({x:plot.left+t*(plot.right-plot.left),y:sample(plot,plot.current,t)})),previous:grid.map(t=>({x:plot.left+t*(plot.right-plot.left),y:sample(plot,plot.previous,t)}))});
 return {original:from,final:to,from:mesh(from),to:mesh(to)};
}
export function plotMorphFrame(plan,progress){if(progress<=0)return plan.original;if(progress>=1)return plan.final;const p=clamp(progress),mix=(a,b)=>a+(b-a)*p;return {left:mix(plan.from.left,plan.to.left),right:mix(plan.from.right,plan.to.right),base:mix(plan.from.base,plan.to.base),current:plan.from.current.map((a,i)=>({x:mix(a.x,plan.to.current[i].x),y:mix(a.y,plan.to.current[i].y)})),previous:plan.from.previous.map((a,i)=>({x:mix(a.x,plan.to.previous[i].x),y:mix(a.y,plan.to.previous[i].y)}))};}
