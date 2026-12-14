// A delayed, cancellable mutation. Nothing is deleted remotely during the undo window.
export function createDeferredDelete({ commit, notify, settled = () => {}, valid = () => true,
  now = () => performance.now(), repeat = setInterval, cancel = clearInterval, duration = 5000 }) {
  let current=null, timer=null, active=true, generation=0, paused=new Set(), left=duration, last=0;
  const stop=()=>{if(timer!==null)cancel(timer);timer=null;};
  const view=()=>current?{...current,left,paused:paused.size>0}:null;
  const emit=()=>{if(active)notify(view());};
  const elapsed=()=>{const t=now();if(current?.phase === "waiting" && !paused.size)left=Math.max(0,left-Math.max(0,t-last));last=t;};
  async function finish(){
    if(!active || !current || current.phase!=="waiting")return;
    if(!valid()){stop();current=null;emit();return;}
    stop();current={...current,phase:"deleting"};const item=current.item,mine=++generation;emit();
    try{await commit(item);if(!active || mine!==generation || !valid())return;current=null;emit();settled(null,item);}
    catch(error){if(!active || mine!==generation || !valid())return;current=null;emit();settled(error,item);}
  }
  return {
    schedule(item){if(!active || current || !valid())return false;current={item,phase:"waiting"};left=duration;last=now();paused.clear();emit();timer=repeat(()=>{elapsed();emit();if(left<=0)void finish();},50);return true;},
    pause(reason,on){if(current?.phase!=="waiting")return;elapsed();if(on)paused.add(reason);else paused.delete(reason);emit();},
    undo(){if(!current || current.phase!=="waiting")return null;const item=current.item;stop();current=null;paused.clear();generation++;emit();return item;},
    dispose(){active=false;generation++;stop();current=null;paused.clear();},
    getSnapshot:view,
  };
}
