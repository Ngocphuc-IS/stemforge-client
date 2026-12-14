// Lucian UX/UI Prompt #029 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#029
import {useId,useRef,useState} from "react";
import {joinTags,splitTags,tagAddition,tagColor,mergePastedTags} from "../../lib/inputMenus";
import "./input-menus.css";
const suggestions=["Acoustic","Electronic","Instrumental","Vocals","Chill"];
export default function TagInput({value,onChange,error,disabled=false,max=10}){
 const id=useId(),input=useRef(null),composing=useRef(false);
 const [editing,setEditing]=useState(null),[armed,setArmed]=useState(false),[notice,setNotice]=useState("");
 const active=editing?.value===value,tags=active?editing.tags:splitTags(value),draft=active?editing.draft:"";
 function update(next,text=""){const serialized=joinTags(next,text);setEditing({value:serialized,tags:next,draft:text});onChange(serialized);setArmed(false);}
 function add(raw=draft){if(disabled)return;if(raw.includes(",")){const merged=mergePastedTags(tags,raw);update(merged);setNotice(merged.length>max?`Use at most ${max} tags.`:"");return true;}const result=tagAddition(tags,raw,max);setNotice(result.error);if(result.tag){update([...tags,result.tag]);setNotice("Added #"+result.tag);}else if(result.error==='That tag already exists.')update(tags);return Boolean(result.tag);}
 function remove(index){if(disabled)return;update(tags.filter((_,i)=>i!==index),draft);setNotice("Tag removed.");input.current?.focus();}
 return <div className="u-form u029" data-field="tags"><div className="u029-head"><label htmlFor={id}>Tags</label><span>{tags.length+(draft.trim()?1:0)} / {max}</span></div>
  <div className="u029-field" data-error={Boolean(error||tags.length+(draft.trim()?1:0)>max)} onClick={e=>{if(e.target===e.currentTarget)input.current?.focus();}}>
   {tags.map((tag,i)=><span className="u029-tag" data-color={tagColor(tag)} data-armed={armed&&i===tags.length-1} key={i+":"+tag}><span>#{tag}</span><button type="button" disabled={disabled} aria-label={"Remove tag "+tag} onClick={()=>remove(i)}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6m0-6-6 6"/></svg></button></span>)}
   <input ref={input} id={id} className="u029-in" value={draft} disabled={disabled} placeholder={tags.length?"Add tag":"Type a tag, press Enter"} autoComplete="off" aria-describedby={id+'-hint'} aria-invalid={error||tags.length+(draft.trim()?1:0)>max?'true':undefined}
    onChange={e=>{const raw=e.target.value;if(raw.includes(',')&&!composing.current){const merged=mergePastedTags(tags,raw);update(merged);setNotice(merged.length>max?`Use at most ${max} tags.`:"");}else{update(tags,raw);setNotice("");}}}
    onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}}
    onBlur={()=>{setArmed(false);if(draft.trim()&&!composing.current)add();}}
    onKeyDown={e=>{if(e.nativeEvent.isComposing||composing.current||e.keyCode===229){if(e.key==='Enter')e.preventDefault();return;}if(e.key==='Enter'||e.key===','){e.preventDefault();add();}else if(e.key==='Backspace'&&!draft&&tags.length){e.preventDefault();if(armed)remove(tags.length-1);else{setArmed(true);setNotice("Press Backspace again to remove #"+tags.at(-1));}}else if(e.key==='Escape'){setArmed(false);}else setArmed(false);}}/>
  </div><p id={id+'-hint'} className="u029-msg" aria-live="polite" data-error={Boolean(error)}>{error||notice||"Enter or comma to add. Optional."}</p>
  <div className="u029-suggestions" role="group" aria-label="Suggested tags">{suggestions.filter(tag=>!tags.some(t=>t.toLowerCase()===tag.toLowerCase())).map(tag=><button type="button" disabled={disabled||tags.length>=max||Boolean(draft.trim())} key={tag} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(draft.trim())return;add(tag);input.current?.focus();}}>+ {tag}</button>)}</div>
 </div>;
}
