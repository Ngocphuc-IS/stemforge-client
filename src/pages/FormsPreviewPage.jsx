// Lucian UX/UI Prompt #264 - MIT License (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#264
import { useState } from "react";
import TextField from "../components/TextField";
import { emailAssistance } from "../lib/formFeedback";
import { EMAIL_RE } from "../auth/formValidation";
const emailError=v=>!v.trim()?"Enter an email address.":EMAIL_RE.test(v.trim())?"":"Enter a valid email address.";
// Reachable only in an explicitly enabled development preview; no account action.
export default function FormsPreviewPage(){
 const [email,setEmail]=useState(""),[notice,setNotice]=useState("");const assist=emailAssistance(email);
 function apply(value,event){const input=event.currentTarget.form?.elements.namedItem("email");setEmail(value);setNotice("");input?.focus({preventScroll:true});}
 return <section className="u244-auth"><h1>Email helper preview</h1><p>Reserved for a future email field. Sign-up still uses username and password.</p>
  <form className="u-form u264 space-y-4" noValidate onSubmit={event=>{event.preventDefault();setNotice(emailError(email)||"Format looks valid. This email has not been verified.");}}>
   <TextField label="Email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} onChange={event=>{setEmail(event.target.value);setNotice("");}} validate={emailError} placeholder="you@example.com"/>
   {assist.domains.length>0&&<div className="u264-domains" role="group" aria-label="Suggested domains">{assist.domains.map(value=><button key={value} type="button" onClick={event=>apply(value,event)}>@{value.split("@")[1]}</button>)}</div>}
   {assist.suggestion&&<button type="button" className="u264-fix" onClick={event=>apply(assist.suggestion,event)}>Did you mean <b>{assist.suggestion}</b>?</button>}
   <button type="submit" className="profile-button profile-primary">Check format</button>
   <p role="status" className="text-sm">{notice}</p>
  </form>
 </section>;
}
