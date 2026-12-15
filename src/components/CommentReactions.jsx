// Lucian UX/UI Prompt #077 - MIT (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#077
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { communityRequest, REACTIONS } from "../lib/communityApi";
import { loginHref } from "../auth/next";
const icons=['\u2764\ufe0f','\ud83d\udd25','\ud83d\udc4f','\ud83d\ude2e'];
function ReactionIcon(){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-8-8"/><path d="M8 14c1 3 7 3 8 0M8 9h.01M13 9h.01M19 2v6m-3-3h6"/></svg>;}
export default function CommentReactions({ trackId, commentId, initial }) {
  const {status}=useAuth(),request=useOwnerRequest(),root=useRef(null),trigger=useRef(null),locked=useRef(false);
  const [open,setOpen]=useState(false),[value,setValue]=useState(initial??{counts:{},mine:null}),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{if(initial)return;const {signal,stale}=request();communityRequest('tracks/'+trackId+'/comments/'+commentId+'/reactions',{signal,auth:'optional'}).then(result=>{if(!stale())setValue(result.data);}).catch(e=>{if(!stale())setError(e.message);});},[trackId,commentId,request,initial]);
  useEffect(()=>{if(!open)return;const outside=e=>{if(!root.current?.contains(e.target))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
  async function react(reaction){if(locked.current||status!=='authed')return;locked.current=true;setBusy(true);setError('');const {signal,stale}=request();try{
    const result=await communityRequest('tracks/'+trackId+'/comments/'+commentId+'/reactions',{method:'PUT',body:{reaction:value.mine===reaction?null:reaction},signal});
    if(!stale()){setValue(result.data);setOpen(false);trigger.current?.focus();}
  }catch(e){if(!stale())setError(e.message);}finally{if(!stale()){locked.current=false;setBusy(false);}}}
  return <div className="u077" ref={root} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}}}>
    {status==='authed'?<button ref={trigger} aria-label="React to comment" aria-expanded={open} disabled={busy} onClick={()=>setOpen(!open)} className="u077-trigger" title="React to comment"><ReactionIcon/></button>:<a href={loginHref()} aria-label="Log in to react" title="Log in to react" className="u077-trigger"><ReactionIcon/></a>}
    {open&&<div className="u077-pop" role="group" aria-label="Choose reaction">{REACTIONS.map((reaction,i)=><button key={reaction} disabled={busy} aria-label={reaction} aria-pressed={value.mine===reaction} onClick={()=>react(reaction)}><span className="u077-emoji">{icons[i]}</span></button>)}</div>}
    {!open&&REACTIONS.map((reaction,i)=>(value.counts[reaction]||0)>0&&<button key={reaction} disabled={busy||status!=='authed'} aria-label={reaction+' '+value.counts[reaction]} aria-pressed={value.mine===reaction} onClick={()=>react(reaction)}><span className="u077-emoji">{icons[i]}</span><span className="u077-count">{value.counts[reaction]}</span></button>)}
    {error&&<p role="alert">{error}</p>}
  </div>;
}
