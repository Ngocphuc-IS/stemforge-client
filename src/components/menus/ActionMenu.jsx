import {useLayoutEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {menuPosition,nextMenuIndex} from "../../lib/inputMenus";
import "../inputs/input-menus.css";
export default function ActionMenu({label,openerRef,point,onClose,children,initialFocus="first"}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const el=ref.current,opener=openerRef?.current;
  const position=()=>{
   const anchor=opener?.getBoundingClientRect();
   const p=menuPosition(point?.x??((anchor?.right??248)-248),point?.y??(anchor?.bottom??0)+10,
    el.offsetWidth,el.scrollHeight+2,{width:innerWidth,height:innerHeight});
   el.style.left=p.left+'px';el.style.top=p.top+'px';el.style.maxHeight=(innerHeight-p.top-8)+'px';
  };
  position();
  const targets=el.querySelectorAll('[role=menuitem]:not(:disabled)');
  targets[initialFocus==='last'?targets.length-1:0]?.focus({preventScroll:true});
  const outside=e=>{if(!el.contains(e.target)&&!opener?.contains(e.target))onClose(false);};
  const changed=e=>{if(e.target instanceof Node&&el.contains(e.target))return;onClose(false);};
  // Focus and smooth error-navigation can still be scrolling the document when a menu opens.
  // Follow a visible anchor during that motion; wheel/touch are explicit dismissal gestures.
  const scrolled=e=>{if(e.target instanceof Node&&el.contains(e.target))return;if(point){onClose(false);return;}
   const anchor=opener?.getBoundingClientRect();
   if(!anchor||anchor.bottom<0||anchor.top>innerHeight){onClose(false);return;}position();
  };
  const observer=new ResizeObserver(position);observer.observe(el);
  document.addEventListener('pointerdown',outside,true);
  window.addEventListener('hashchange',changed);window.addEventListener('resize',changed);
  window.addEventListener('scroll',scrolled,true);
  window.addEventListener('wheel',changed,{capture:true,passive:true});
  window.addEventListener('touchmove',changed,{capture:true,passive:true});
  return()=>{observer.disconnect();document.removeEventListener('pointerdown',outside,true);
   window.removeEventListener('hashchange',changed);window.removeEventListener('resize',changed);
   window.removeEventListener('scroll',scrolled,true);window.removeEventListener('wheel',changed,true);
   window.removeEventListener('touchmove',changed,true);
  };
 },[openerRef,point,onClose,initialFocus]);
 return createPortal(<div className="u-menu u408-m" role="menu" aria-label={label} ref={ref} onKeyDown={e=>{
  const items=[...ref.current.querySelectorAll('[role=menuitem]:not(:disabled)')],i=items.indexOf(document.activeElement);
  if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();items[nextMenuIndex(i,e.key,items.length)]?.focus();}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose(true);}
  else if(e.key==='Tab'){openerRef?.current?.focus({preventScroll:true});onClose(false);}
 }}>{children}</div>,document.body);
}
