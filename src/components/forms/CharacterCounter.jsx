// Lucian UX/UI Prompt #467 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#467
import { characterBudget } from "../../lib/formFeedback";
export default function CharacterCounter({ value, limit, trim=true, id }) {
 const b=characterBudget(value,limit,trim),circ=2*Math.PI*12;
 const announcement=b.left===0?"Character limit reached.":b.left===b.warning?`${b.left} characters left.`:b.left===-1?"Character limit exceeded.":"";
 return <span className="u467-counter" data-state={b.state}>
  <span id={id} className="u467-copy">{b.left<0?`${-b.left} over the limit`:`${b.used}/${limit}`}</span>
  <span className="u467-ring" aria-hidden="true"><svg viewBox="0 0 30 30"><circle className="bg" cx="15" cy="15" r="12"/><circle className="fg" cx="15" cy="15" r="12" strokeDasharray={`${circ*b.fraction} ${circ}`}/></svg><b>{b.left}</b></span>
  <span className="sr-only" role="status">{announcement}</span>
 </span>;
}
