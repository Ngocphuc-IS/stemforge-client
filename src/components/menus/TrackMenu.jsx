import MixFeedback from "../MixFeedback";
import {loginHref} from "../../auth/next";
import MenuIcon from "./MenuIcon";
// Lucian UX/UI Prompt #038 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#038
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react";
import {useAuth} from "../../auth/useAuth";
import ActionMenu from "./ActionMenu";
export default function TrackMenu({track,card,onEdit,onDelete,likeControl}){
 const{epoch,status,user}=useAuth(),trigger=useRef(null),returnTarget=useRef(null),alive=useRef(true),[opened,setOpened]=useState(null),[notice,setNotice]=useState(null);const open=opened?.epoch===epoch;
 const currentEpoch=useRef(epoch);useLayoutEffect(()=>{currentEpoch.current=epoch;},[epoch]);
 const close=useCallback(restore=>{setOpened(null);if(restore)(returnTarget.current??trigger.current)?.focus({preventScroll:true});},[]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{const root=card.current;const launch=e=>{if(e.shiftKey)return;e.preventDefault();returnTarget.current=e.target.closest("a,button")??trigger.current;setNotice(null);setOpened({epoch,point:{x:e.clientX,y:e.clientY}});};const keyboard=e=>{if((e.shiftKey&&e.key==='F10')||e.key==='ContextMenu'){e.preventDefault();returnTarget.current=e.target;setOpened({epoch});}};root?.addEventListener('contextmenu',launch);root?.addEventListener('keydown',keyboard);return()=>{root?.removeEventListener('contextmenu',launch);root?.removeEventListener('keydown',keyboard);};},[card,epoch]);
 async function copy(){close(false);try{await navigator.clipboard.writeText(new URL('#/tracks/'+track._id,location.href).href);if(alive.current&&currentEpoch.current===epoch)setNotice({epoch,text:"Track link copied."});}catch{if(alive.current&&currentEpoch.current===epoch)setNotice({epoch,tone:"error",text:"Could not copy. Open the mixer and copy its address."});}}
 const owner=status==='authed'&&user?._id===track.artistId;
 return <><button className="u038-more" type="button" ref={trigger} aria-haspopup="menu" aria-expanded={Boolean(open)} aria-label={'Track actions for '+track.title} onClick={()=>{returnTarget.current=trigger.current;setNotice(null);setOpened(open?null:{epoch});}}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></svg></button>
 {open&&<ActionMenu label={'Track actions for '+track.title} openerRef={returnTarget} point={opened.point} onClose={close}><div className="u408-hd"><strong>{track.title}</strong></div><a role="menuitem" tabIndex={-1} href={'#/tracks/'+track._id} onClick={()=>close(false)}><MenuIcon name="play"/>Open mixer <span aria-hidden="true">&#8599;</span></a><button role="menuitem" tabIndex={-1} onClick={copy}><MenuIcon name="link"/>Copy Track link</button>{likeControl ? <button role="menuitem" tabIndex={-1} disabled={likeControl.busy} onClick={likeControl.toggle} aria-label={`${likeControl.liked?'Unlike':'Like'} (${likeControl.count} likes)`}><MenuIcon name="heart"/>{likeControl.busy?'Updating...':likeControl.liked?'Unlike':'Like'}<span className="u-menu-count">{likeControl.count}</span></button>
 : <button role="menuitem" tabIndex={-1} onClick={()=>{close(false);card.current?.querySelector('[data-track-like] button')?.click();}}><MenuIcon name="heart"/>Like / Unlike</button>}
 {likeControl?.message && <div className="u-menu-feedback" role="status">{likeControl.message.text}{likeControl.message.withLogin&&<> <a role="menuitem" tabIndex={-1} href={loginHref()} onClick={()=>close(false)}>Log in</a></>}</div>}{owner&&onEdit&&<button role="menuitem" tabIndex={-1} onClick={()=>{close(false);onEdit();}}><MenuIcon name="edit"/>Edit Track</button>}{owner&&onDelete&&<button role="menuitem" tabIndex={-1} className="u-menu-danger" onClick={()=>{close(false);onDelete();}}><MenuIcon name="trash"/>Delete Track...</button>}</ActionMenu>}
 <MixFeedback feedback={notice?.epoch===epoch ? {message:notice.text,tone:notice.tone} : null} onDismiss={()=>setNotice(null)}/>
 </>;
}
