// Lucian UX/UI Prompts #434/#467 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/
import { useEffect, useId, useRef, useState } from "react";
import CharacterCounter from "./forms/CharacterCounter";
import { characterBudget, overflowParts } from "../lib/formFeedback";
import "./forms/form-effects.css";
// Controlled values and parent errors remain authoritative. Local checks never call an API.
export default function TextField({ label,error,hint,type="text",validate,counterLimit,trimCount=true,multiline=false,fieldKey,...input }) {
 const generated=useId(),id=input.id??generated,control=useRef(null),mirror=useRef(null),composing=useRef(false);
 const [shown,setShown]=useState(false),[touched,setTouched]=useState(false),[checked,setChecked]=useState(null);
 const value=String(input.value??""),password=type==="password";
 useEffect(()=>{
  if(!touched||!validate||composing.current)return;
  const timer=setTimeout(()=>setChecked({value,error:validate(value)}),800);return()=>clearTimeout(timer);
 },[value,touched,validate]);
 const budget=counterLimit?characterBudget(value,counterLimit,trimCount):null;
 const local=checked?.value===value?checked.error:"";
 const message=error || (budget?.left<0?`Use at most ${counterLimit} characters.`:local);
 const good=!message&&Boolean(validate)&&checked?.value===value&&!checked.error&&Boolean(value.trim());
 const state=message?"error":good?"valid":"idle";
 const [head,tail]=budget?.left<0?overflowParts(value,counterLimit,trimCount):[value,""];
 const described=[input["aria-describedby"],message?`${id}-err`:hint?`${id}-hint`:null,counterLimit?`${id}-count`:null].filter(Boolean).join(" ")||undefined;
 function check(){setTouched(true);if(validate&&!composing.current)setChecked({value,error:validate(value)});}
 const events={...input,id,ref:control,type:multiline?undefined:password&&shown?"text":type,maxLength:counterLimit?undefined:input.maxLength,
  "aria-invalid":message?"true":input["aria-invalid"],"aria-describedby":described,
  onBlur:event=>{input.onBlur?.(event);check();},
  onCompositionStart:event=>{composing.current=true;input.onCompositionStart?.(event);},
  onCompositionEnd:event=>{composing.current=false;input.onCompositionEnd?.(event);if(touched&&validate)setChecked({value:event.currentTarget.value,error:validate(event.currentTarget.value)});},
  onKeyDown:event=>{input.onKeyDown?.(event);if(event.key==="Enter"&&(event.nativeEvent.isComposing||composing.current))event.preventDefault();},
  onScroll:event=>{if(mirror.current)mirror.current.scrollTop=event.currentTarget.scrollTop;input.onScroll?.(event);},
  className:`u434-input ${input.className??""}`};
 return <div className="u-form u434" data-state={state} data-field={fieldKey??input.name??label} data-password={password}>
  <label htmlFor={id}>{label}</label>
  <div className="u434-box" data-multiline={multiline}>
   {multiline&&tail&&<div className="u467-mirror" ref={mirror} aria-hidden="true">{head}<mark>{tail}</mark>{"\u200b"}</div>}
   {multiline?<textarea {...events} rows={input.rows??4}/>:<input {...events}/>}
   {!multiline&&<span className="u434-tail"><span className="u434-icon" aria-hidden="true">{message?<svg viewBox="0 0 24 24"><path d="M12 6v8m0 3v1"/></svg>:good?<svg viewBox="0 0 24 24"><path d="m5.5 12.5 4 4 9-9.5"/></svg>:null}</span>
    {password&&<button type="button" className="u434-show" onClick={()=>setShown(v=>!v)} aria-pressed={shown}>{shown?"Hide":"Show"}<span className="sr-only"> password</span></button>}</span>}
  </div>
  <div className="u434-foot"><div className="u434-message" aria-live="polite" aria-atomic="true">
   {message?<p id={`${id}-err`} className="u434-error">{message}</p>:hint?<p id={`${id}-hint`}>{hint}</p>:good?<p className="u434-success">Format looks good.</p>:null}
  </div>{counterLimit&&<CharacterCounter id={`${id}-count`} value={value} limit={counterLimit} trim={trimCount}/>}</div>
 </div>;
}
