import MenuIcon from "./MenuIcon";
// Lucian UX/UI Prompt #408 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#408
import {useCallback,useRef,useState} from "react";
import {useAuth} from "../../auth/useAuth";
import {publicName} from "../../lib/publicName";
import UserAvatar from "../UserAvatar";
import ActionMenu from "./ActionMenu";
export default function AccountMenu(){
 const{user,logout,epoch}=useAuth(),button=useRef(null),[opened,setOpened]=useState(null),open=opened?.epoch===epoch;
 const close=useCallback(restore=>{setOpened(null);if(restore)button.current?.focus({preventScroll:true});},[]);
 return <div className="u408"><button type="button" className="u408-av" ref={button} aria-haspopup="menu" aria-expanded={open} aria-label="Open account menu" onClick={()=>setOpened(open?null:{epoch})} onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpened({epoch,last:e.key==='ArrowUp'});}}}><UserAvatar user={user} className="account-avatar"/><span>{publicName(user,'Account')}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button>
 {open&&<ActionMenu initialFocus={opened.last?"last":"first"} label="Account menu" openerRef={button} onClose={close}><div className="u408-hd"><strong>{publicName(user)}</strong><span>@{user.username}</span></div><a role="menuitem" tabIndex={-1} href={'#/users/'+user._id} onClick={()=>close(false)}><MenuIcon name="profile"/>My profile <span aria-hidden="true">&#8599;</span></a><a role="menuitem" tabIndex={-1} href="#/account" onClick={()=>close(false)}><MenuIcon name="settings"/>Account settings</a><a role="menuitem" tabIndex={-1} href="#/my-mixes" onClick={()=>close(false)}><MenuIcon name="mix"/>My mixes</a><div role="separator"/><button role="menuitem" tabIndex={-1} className="u-menu-danger" onClick={()=>{close(false);logout();}}><MenuIcon name="out"/>Sign out</button></ActionMenu>}
 </div>;
}
