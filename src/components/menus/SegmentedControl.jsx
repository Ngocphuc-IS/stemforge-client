// Lucian UX/UI Prompt #047 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#047
import {useState} from "react";
import {nextMenuIndex} from "../../lib/inputMenus";
import "../inputs/input-menus.css";
export default function SegmentedControl({label,value,options,onChange}){
 const [direction,setDirection]=useState('right'),index=Math.max(0,options.findIndex(o=>o.value===value));
 function select(i){if(options[i].value===value)return;setDirection(i>index?'right':'left');onChange(options[i].value);}
 return <div className="u047-seg" role="radiogroup" aria-label={label} data-direction={direction} style={{'--count':options.length,'--selected':index}}><span className="u047-knob" aria-hidden="true"/>{options.map((option,i)=><button type="button" role="radio" aria-checked={value===option.value} tabIndex={i===index?0:-1} key={option.value} onClick={()=>select(i)} onKeyDown={e=>{if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const next=nextMenuIndex(i,e.key,options.length);select(next);e.currentTarget.parentElement.querySelectorAll('[role=radio]')[next]?.focus();}}}>{option.label}</button>)}</div>;
}
