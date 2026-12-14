// Lucian UX/UI Prompt #417 / MIT License (c) 2026 Seokwoooo / https://lucianlabs.dev/uxui-prompt/#417
import { useLayoutEffect, useRef } from 'react';
import { LogoMark } from './Logo';
import { useAppearance } from '../hooks/useChristmasSeason';
import NavigationIcon from './NavigationIcon';
import { NAVIGATION, activeNavigation } from '../lib/navigation';
export default function CollapsibleSidebar({ route, home, collapsed, onToggle, mobile, open, onClose, signedIn, id }) {
  const root = useRef(null), navigation = useRef(null), anchors = useRef(new Map());
  const active = activeNavigation(route,home), items = NAVIGATION.filter(item => !item.signedIn || signedIn), christmas = useAppearance()==='christmas';
  useLayoutEffect(() => {
    const update=()=>{const item=anchors.current.get(active);navigation.current.style.setProperty('--py',(item?.offsetTop??0)+'px');navigation.current.style.setProperty('--ph',(item?.offsetHeight??44)+'px');};
    update();const observer=new ResizeObserver(update);observer.observe(navigation.current);return()=>observer.disconnect();
  },[active,collapsed,signedIn,mobile,open]);
  useLayoutEffect(()=>{
    if(!mobile||!open)return;
    const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    root.current.querySelector('[aria-current="page"]')?.focus();
    if(!root.current.contains(document.activeElement))root.current.querySelector('a')?.focus();
    return()=>{document.body.style.overflow=previous;};
  },[mobile,open,signedIn]);
  function keys(event){
    if(mobile&&open&&event.key==='Escape'){event.preventDefault();onClose(true);return;}
    if(mobile&&open&&event.key==='Tab'){
      const targets=[...root.current.querySelectorAll('a[href],button:not([disabled])')],first=targets[0],last=targets.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }
    const anchor=event.target.closest('.u417-it');if(!anchor)return;
    const targets=[...navigation.current.querySelectorAll('a')],index=targets.indexOf(anchor);
    const next=event.key==='ArrowDown'?index+1:event.key==='ArrowUp'?index-1:event.key==='Home'?0:event.key==='End'?targets.length-1:null;
    if(next!==null&&targets[next]){event.preventDefault();targets[next].focus();}
  }
  return <>
    {mobile&&open&&<div className="u417-backdrop" aria-hidden="true" onPointerDown={()=>onClose(true)}/>}
    <aside id={id} ref={root} className={'u417 '+(!mobile&&collapsed?'is-rail ':'')+(mobile&&open?'is-open':'')} aria-label="Main navigation" role={mobile&&open?'dialog':undefined} aria-modal={mobile&&open?true:undefined} inert={mobile&&!open?true:undefined} onKeyDown={keys}>
      <div className="u417-sb">
        <a className="u417-hd" href="#/" aria-label="StemForge home" onClick={()=>mobile&&onClose(false)}><LogoMark decorative festive={christmas} className="u417-logo"/><b className="u417-lb">StemForge</b></a>
        <nav ref={navigation} className="u417-nav" aria-label="Main">
          <span className="u417-pl" style={{opacity:active?1:0}} aria-hidden="true"/>
          {items.map((item,i)=><a key={item.id} ref={element=>{if(element)anchors.current.set(item.id,element);else anchors.current.delete(item.id);}} className={'u417-it '+(i>0&&item.group!==items[i-1].group?'u417-group-start':'')} href={item.href} aria-current={active===item.id?'page':undefined} aria-label={item.label} title={item.label} onClick={()=>mobile&&onClose(false)}><NavigationIcon name={item.icon}/><span className="u417-lb">{item.label}</span>{!mobile&&collapsed&&<span className="u417-tooltip" aria-hidden="true">{item.label}</span>}</a>)}
        </nav>
        <button className="u417-tg" type="button" aria-label={mobile?'Close navigation':collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={mobile?open:!collapsed} aria-controls={id} onClick={()=>mobile?onClose(true):onToggle()}><NavigationIcon name={mobile?'close':'chevron'}/></button>
      </div>
    </aside>
  </>;
}
