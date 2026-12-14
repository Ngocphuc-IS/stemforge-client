// Lucian UX/UI Prompt #244 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#244
import { focusField } from "../../lib/formFeedback";
import "./form-effects.css";
export default function ErrorSummary({ errors, labels={}, scope }) {
 const entries=Object.entries(errors??{}).filter(([,value])=>value);
 if(!entries.length)return null;
 return <div className="u-form u244-summary" role="alert"><strong><span aria-hidden="true">!</span>{entries.length} {entries.length===1?"field needs":"fields need"} attention</strong>
  <ul>{entries.map(([key,message])=><li key={key}><button type="button" onClick={()=>focusField(scope.current,key)}>{labels[key]??key}: {message}</button></li>)}</ul>
 </div>;
}
