export function characterBudget(value, limit, trim = true) {
  const text=String(value ?? ""), normalized=trim?text.trim():text, used=normalized.length;
  const left=limit-used, warning=Math.max(1,Math.ceil(limit*.2));
  return {used,left,warning,state:left<0?"over":left<=warning?"warn":"normal",fraction:Math.min(1,used/limit)};
}
// Split on the same UTF-16 budget as the backend, without slicing an emoji in half.
export function overflowParts(value, limit, trim = true) {
  const text=String(value ?? "");if(characterBudget(text,limit,trim).left>=0)return [text,""];
  let at=(trim?text.length-text.trimStart().length:0)+limit;
  if(at>0&&/[\uD800-\uDBFF]/.test(text[at-1])&&/[\uDC00-\uDFFF]/.test(text[at]??""))at--;
  return [text.slice(0,at),text.slice(at)];
}
export const lengthError=(value,limit,{required=false,label="This field"}={})=>{
  const text=String(value??"").trim();
  if(required&&!text)return `Enter ${label.toLowerCase()}.`;
  return text.length>limit?`Use at most ${limit} characters.`:"";
};
export function httpsImageError(value) {
  if(!String(value??"").trim())return "";
  try{const url=new URL(value.trim());if(url.protocol!=="https:"||!url.hostname||url.username||url.password||value.trim().length>2048)throw Error();return "";}
  catch{return "Use an HTTPS image URL, or leave it blank.";}
}
export const fieldRules={displayName:v=>lengthError(v,80),bio:v=>lengthError(v,280),mixTitle:v=>lengthError(v,100,{required:true,label:"a mix name"})};
export function focusField(scope, key) {
  const wrapper=[...scope?.querySelectorAll("[data-field]")??[]].find(el=>el.dataset.field===key);
  const target=wrapper?.querySelector("input:not([disabled]),textarea:not([disabled]),select:not([disabled])")??wrapper?.querySelector("button:not([disabled])")??wrapper;
  if(!target)return false;
  target.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});target.focus({preventScroll:true});return true;
}
export function focusFirstError(scope, errors) {for(const key of Object.keys(errors))if(errors[key]&&focusField(scope,key))return true;return false;}
const domains=["gmail.com","outlook.com","icloud.com","yahoo.com"];
const typos={"gmial.com":"gmail.com","gamil.com":"gmail.com","gmail.con":"gmail.com","gmai.com":"gmail.com","outlok.com":"outlook.com","outlook.con":"outlook.com","icloud.con":"icloud.com","yahoo.con":"yahoo.com"};
export function emailAssistance(value) {
  const text=String(value??"").trim(),at=text.indexOf("@");
  if(at<=0||text.indexOf("@",at+1)!==-1)return {domains:[],suggestion:null};
  const local=text.slice(0,at),domain=text.slice(at+1).toLowerCase();
  return {domains:domain?[]:domains.map(d=>local+"@"+d),suggestion:typos[domain]?local+"@"+typos[domain]:null};
}
