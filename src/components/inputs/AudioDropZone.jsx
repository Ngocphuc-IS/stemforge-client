// Lucian UX/UI Prompt #032 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#032
import {useRef,useState} from "react";
import "./input-menus.css";
export default function AudioDropZone({onFiles,disabled,limits}){
 const picker=useRef(null),depth=useRef(0);const[over,setOver]=useState(false);
 function files(event){return [...(event.dataTransfer?.types??[])].includes('Files');}
 return <div className="u032" data-over={!disabled&&over} onDragEnter={e=>{if(!files(e))return;e.preventDefault();depth.current++;if(!disabled)setOver(true);}} onDragOver={e=>{if(!files(e))return;e.preventDefault();e.dataTransfer.dropEffect=disabled?'none':'copy';}} onDragLeave={()=>{depth.current=Math.max(0,depth.current-1);if(!depth.current)setOver(false);}} onDrop={e=>{if(!files(e))return;e.preventDefault();depth.current=0;setOver(false);if(!disabled)onFiles(e.dataTransfer.files);}}>
  <button className="u032-zone" type="button" disabled={disabled} onClick={()=>picker.current?.click()}><svg className="u032-dash" aria-hidden="true"><rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="23"/></svg><span className="u032-orb" aria-hidden="true"><svg viewBox="0 0 28 28"><path d="M8.5 20.5H7a5 5 0 0 1-.6-10 7 7 0 0 1 13.4-1.6A5.5 5.5 0 0 1 21 20.5h-1.5M14 13v10M10.5 16.5L14 13l3.5 3.5"/></svg></span><strong>{disabled?'Stem selection is locked':'Drop stems here or browse files'}</strong><span>{limits.extensions.join(' / ').toUpperCase()} - {limits.maxFileBytes/1024/1024} MiB per file</span></button>
  <input ref={picker} type="file" multiple accept={limits.extensions.join(',')} disabled={disabled} tabIndex={-1} aria-label="Choose stem files" className="sr-only" onChange={e=>{if(!disabled)onFiles(e.target.files);e.target.value='';}}/>
 </div>;
}
export function UploadMotion({status}){return <span className="u032-motion" data-status={status} aria-hidden="true">{status==='done'?<svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>:status==='uploading'?<i/>:null}</span>;}
