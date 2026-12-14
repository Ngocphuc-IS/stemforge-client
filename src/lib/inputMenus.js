export const splitTags=value=>String(value??"").split(",").map(t=>t.trim()).filter(Boolean);
export const joinTags=(tags,draft="")=>[...tags,...(draft?[draft]:[])].join(", ");
export function tagColor(value){let h=0;for(const c of value)h=(h*31+c.charCodeAt(0))>>>0;return h%6;}
export function tagAddition(tags,raw,max=10){const tag=raw.trim().replace(/^#/,"");if(!tag)return{error:"",tag:null};if(tags.some(t=>t.toLowerCase()===tag.toLowerCase()))return{error:"That tag already exists.",tag:null};if(tags.length>=max)return{error:`Use at most ${max} tags.`,tag:null};return{error:"",tag};}
export function menuPosition(x,y,width,height,viewport){const gap=8,w=Math.min(width,viewport.width-2*gap),h=Math.min(height,viewport.height-2*gap);return{left:Math.max(gap,Math.min(x,viewport.width-w-gap)),top:Math.max(gap,Math.min(y,viewport.height-h-gap))};}
export function nextMenuIndex(index,key,length){if(!length)return -1;if(key==='Home')return 0;if(key==='End')return length-1;const delta=['ArrowRight','ArrowDown'].includes(key)?1:['ArrowLeft','ArrowUp'].includes(key)?-1:0;return delta?(index+delta+length)%length:index;}
// Paste keeps excess tags visible for correction; it never silently truncates the payload.
export function mergePastedTags(existing,raw){const result=[...existing];for(const text of splitTags(raw)){const tag=text.replace(/^#/,"");if(tag&&!result.some(t=>t.toLowerCase()===tag.toLowerCase()))result.push(tag);}return result;}
