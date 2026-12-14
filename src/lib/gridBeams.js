// Lucian UX/UI Prompt #226 / MIT License (c) 2026 Seokwoooo / https://lucianlabs.dev/uxui-prompt/#226
export const GRID_CELL = 48;
export function spawnBeam(width,height,random=Math.random) {
  const vertical=random()<.5,lines=Math.max(1,Math.floor((vertical?width:height)/GRID_CELL)-1);
  const direction=random()<.5?1:-1;
  return {vertical,line:(1+Math.floor(random()*lines))*GRID_CELL-1,
    position:direction>0?-60:(vertical?height:width)+60,direction,
    speed:110+random()*90,length:50+random()*40,color:Math.floor(random()*3)};
}
export function advanceBeams(beams,elapsed,width,height) {
  const dt=Math.min(.05,Math.max(0,elapsed));
  return beams.map(beam=>({...beam,position:beam.position+beam.direction*beam.speed*dt}))
    .filter(beam=>beam.direction>0?beam.position<(beam.vertical?height:width)+70:beam.position>-70);
}

// Shared grid/beam camera motion stays continuous and pauses with the render loop.
export function gridOffset(seconds) {
  return Math.sin(seconds * Math.PI / 7) * 24;
}
