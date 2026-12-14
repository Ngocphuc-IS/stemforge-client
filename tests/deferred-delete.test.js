import test from "node:test";
import assert from "node:assert/strict";
import { createDeferredDelete } from "../src/lib/deferredDelete.js";
function fixture(options={}) {
  let t=0,tick=null,cleared=0;const calls=[],views=[],settled=[];
  const c=createDeferredDelete({commit:async item=>calls.push(item),notify:v=>views.push(v),settled:(...v)=>settled.push(v),now:()=>t,repeat:fn=>{tick=fn;return 1;},cancel:()=>{tick=null;cleared++;},...options});
  return {c,calls,views,settled,advance:async ms=>{t+=ms;tick?.();await Promise.resolve();await Promise.resolve();},get cleared(){return cleared;}};
}
const item={_id:"a",revision:3,title:"Night mix"};
test("no DELETE during window; expiry commits the original id/revision exactly once",async()=>{const f=fixture();assert.equal(f.c.schedule(item),true);await f.advance(4999);assert.equal(f.calls.length,0);await f.advance(1);assert.deepEqual(f.calls,[item]);assert.equal(f.c.getSnapshot(),null);await f.advance(10000);assert.equal(f.calls.length,1);assert.equal(f.cleared,1);});
test("Undo restores without a remote mutation and timer is removed",async()=>{const f=fixture();f.c.schedule(item);await f.advance(2000);assert.equal(f.c.undo(),item);await f.advance(10000);assert.equal(f.calls.length,0);assert.equal(f.c.getSnapshot(),null);});
test("hover and keyboard focus pause independently",async()=>{const f=fixture();f.c.schedule(item);await f.advance(1000);f.c.pause("hover",true);f.c.pause("focus",true);await f.advance(9000);f.c.pause("hover",false);await f.advance(9000);assert.equal(f.c.getSnapshot().left,4000);f.c.pause("focus",false);await f.advance(3999);assert.equal(f.calls.length,0);await f.advance(1);assert.equal(f.calls.length,1);});
test("a backgrounded tab cannot extend five seconds by throttling ticks",async()=>{const f=fixture();f.c.schedule(item);await f.advance(60000);assert.equal(f.calls.length,1);});
test("second deletion is blocked rather than silently finalizing the first",async()=>{const f=fixture();f.c.schedule(item);assert.equal(f.c.schedule({_id:"b"}),false);f.c.undo();await f.advance(6000);assert.equal(f.calls.length,0);});
test("leaving cancels a pending deletion and cleans its timer",async()=>{const f=fixture();f.c.schedule(item);f.c.dispose();await f.advance(6000);assert.equal(f.calls.length,0);assert.equal(f.cleared,1);});
test("account change immediately before expiry never sends a mutation",async()=>{let valid=true;const f=fixture({valid:()=>valid});f.c.schedule(item);valid=false;await f.advance(5001);assert.equal(f.calls.length,0);assert.equal(f.c.getSnapshot(),null);});
test("late successful response after unmount cannot notify or refetch",async()=>{let resolve;const f=fixture({commit:()=>new Promise(r=>resolve=r)});f.c.schedule(item);await f.advance(5000);assert.equal(f.c.getSnapshot().phase,"deleting");const n=f.views.length;f.c.dispose();resolve();await Promise.resolve();await Promise.resolve();assert.equal(f.views.length,n);assert.equal(f.settled.length,0);});
test("late error after session change cannot affect a new session",async()=>{let reject,valid=true;const f=fixture({valid:()=>valid,commit:()=>new Promise((_,r)=>reject=r)});f.c.schedule(item);await f.advance(5000);valid=false;reject(Error("old failure"));await Promise.resolve();await Promise.resolve();assert.equal(f.settled.length,0);});
test("remote failure is surfaced without claiming restoration or success",async()=>{const error=Error("unknown network result"),f=fixture({commit:async()=>{throw error;}});f.c.schedule(item);await f.advance(5000);assert.equal(f.settled[0][0],error);assert.equal(f.c.getSnapshot(),null);});
