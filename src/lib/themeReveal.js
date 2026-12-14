// Lucian UX/UI Prompt #219 / MIT License (c) 2026 Seokwoooo / https://lucianlabs.dev/uxui-prompt/#219
export function revealGeometry({x,y,width,height}) {
  const cx=Math.max(0,Math.min(width,Number.isFinite(x)?x:width/2));
  const cy=Math.max(0,Math.min(height,Number.isFinite(y)?y:height/2));
  return {x:cx,y:cy,radius:Math.ceil(Math.hypot(Math.max(cx,width-cx),Math.max(cy,height-cy)))};
}
// A browser snapshot animates; there is only one live app/audio engine/socket tree.
export async function revealTheme(apply,point,doc=document) {
  const view=doc.defaultView,root=doc.documentElement;
  if(!doc.startViewTransition||view.matchMedia('(prefers-reduced-motion: reduce)').matches){apply();return false;}
  const geometry=revealGeometry({...point,width:view.innerWidth,height:view.innerHeight});
  let applied=false,transition;
  const update=()=>{if(!applied){applied=true;apply();}};
  try{
    root.classList.add('u219-transition');transition=doc.startViewTransition(update);
    // finished may reject independently of ready when navigation interrupts a snapshot.
    const finished=transition.finished.catch(()=>{});
    try{await transition.ready;const animation=root.animate([
      {clipPath:'circle(0px at '+geometry.x+'px '+geometry.y+'px)'},
      {clipPath:'circle('+geometry.radius+'px at '+geometry.x+'px '+geometry.y+'px)'}
    ],{duration:700,easing:'cubic-bezier(.65,0,.35,1)',pseudoElement:'::view-transition-new(root)'});await animation.finished.catch(()=>{});}
    catch{update();transition.skipTransition?.();}
    await finished;return true;
  }catch{update();return false;}
  finally{root.classList.remove('u219-transition');}
}
