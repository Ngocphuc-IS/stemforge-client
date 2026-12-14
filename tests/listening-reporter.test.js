import test from 'node:test';
import assert from 'node:assert/strict';
import { ListeningReporter, isAudible } from '../src/lib/listeningReporter.js';
import { changeLabel, graphPoints } from '../src/lib/insights.js';
function fixture(send) {
 let time=0;const state={playing:true,duration:120,masterVolume:1,stems:[{volume:1,muted:false,solo:false,error:null}]};
 const engine={ctx:{currentTime:0,state:'running'},currentTime:0,getSnapshot:()=>state};
 const calls=[];const reporter=new ListeningReporter({engine,requestId:'fixed-intent',now:()=>time,send:async(id,body)=>{calls.push({id,body:structuredClone(body)});return send?send(id,body):{data:{eligible:true,sessionId:'session',seq:body.seq??0,qualified:false}};}});
 return{state,engine,reporter,calls,async advance(ms){time+=ms;engine.ctx.currentTime+=ms/1000;engine.currentTime+=ms/1000;await reporter.tick();}};
}
test('only actually running audible mixer channels qualify: not pause, master mute, all-muted, silent solo or loading',()=>{
 const f=fixture();assert.equal(isAudible(f.engine),true);
 f.state.playing=false;assert.equal(isAudible(f.engine),false);f.state.playing=true;
 f.state.masterVolume=0;assert.equal(isAudible(f.engine),false);f.state.masterVolume=1;
 f.state.stems[0].muted=true;assert.equal(isAudible(f.engine),false);f.state.stems[0].muted=false;
 f.state.stems.push({volume:0,solo:true,muted:false});assert.equal(isAudible(f.engine),false);f.state.stems[1].volume=.5;assert.equal(isAudible(f.engine),true);
 f.engine.ctx.state='suspended';assert.equal(isAudible(f.engine),false);f.engine.ctx.state='running';f.engine.currentTime=120;assert.equal(isAudible(f.engine),false);
});
test('seek changes timeline but never manufactures elapsed listening credit',async()=>{
 const f=fixture();await f.advance(1000);f.engine.currentTime=90;await f.advance(1000);assert.equal(f.reporter.total,2000);assert.equal(f.calls.length,1);
});
test('pause and mute transitions stop credit while retaining one listening intent',async()=>{
 const f=fixture();await f.advance(1000);f.state.playing=false;f.reporter.sample();await f.advance(5000);assert.equal(f.reporter.total,1000);
 f.state.playing=true;f.reporter.sample();await f.advance(5000);assert.equal(f.reporter.total,6000);assert.equal(f.calls.filter(row=>row.id===null).length,1);
});
test('a lost session-start response retries the same UUID, with no replacement intent',async()=>{
 let failures=1;const f=fixture(()=>{if(failures--)throw new Error('offline');return{data:{eligible:true,sessionId:'session',seq:0}};});await f.advance(1000);await f.advance(5000);assert.equal(f.calls.length,2);assert.deepEqual(f.calls[0],f.calls[1]);
});
test('a lost heartbeat response retries identical sequence/body despite further playback',async()=>{
 let failures=1;const f=fixture((id,body)=>{if(id&&failures--)throw new Error('response lost after commit');return{data:{eligible:true,sessionId:'session',seq:body.seq??0}};});
 await f.advance(1000);await f.advance(5000);await f.advance(5000);assert.deepEqual(f.calls[1],f.calls[2]);assert.equal(f.reporter.seq,1);
});
test('a qualified receipt ends reporting, and repeated loops cannot add counts',async()=>{
 const f=fixture((id,body)=>({data:{eligible:true,sessionId:'session',seq:body.seq??0,qualified:Boolean(id)}}));await f.advance(1000);await f.advance(5000);await f.advance(60000);assert.equal(f.calls.length,2);
});
test('legacy ineligible responses and expired sessions end telemetry without touching audio',async()=>{
 const f=fixture(()=>({data:{eligible:false}}));await f.advance(1000);await f.advance(5000);assert.equal(f.calls.length,1);assert.equal(f.state.playing,true);
 const g=fixture(()=>{throw Object.assign(new Error('expired'),{status:410});});await g.advance(1000);await g.advance(5000);assert.equal(g.calls.length,1);assert.equal(g.state.playing,true);
});
test('429 follows Retry-After instead of retrying each sample',async()=>{
 const f=fixture(()=>{throw Object.assign(new Error('wait'),{status:429,retryAfter:30});});await f.advance(1000);await f.advance(29000);assert.equal(f.calls.length,1);await f.advance(1001);assert.equal(f.calls.length,2);
});
test('unmount/session change cancels any late callback and further requests',async()=>{
 let resolve;const f=fixture(()=>new Promise(done=>{resolve=done;}));const pending=f.advance(1000);f.reporter.stop();resolve({data:{eligible:true,sessionId:'old',seq:0}});await pending;assert.equal(f.reporter.sessionId,null);await f.advance(5000);assert.equal(f.calls.length,1);
});
test('unreadable successful response does not invent a new listening intent',async()=>{
 const f=fixture(()=>{throw Object.assign(new Error('unreadable JSON'),{status:200});});await f.advance(1000);await f.advance(5000);assert.deepEqual(f.calls[0],f.calls[1]);
});
test('stats comparisons do not show invented percentages for zero baseline',()=>{
 assert.equal(changeLabel(0,0),'No change from previous period');assert.equal(changeLabel(12,0),'New listening activity');assert.equal(changeLabel(15,10),'+50% vs previous period');assert.equal(changeLabel(0,10),'-100% vs previous period');
});
test('empty/zero chart geometry remains finite, and values are mapped without invented activity',()=>{
 assert.deepEqual(graphPoints([]),[]);const points=graphPoints([{day:'one',listens:0},{day:'two',listens:4}]);assert.ok(points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));assert.ok(points[0].y>points[1].y);assert.deepEqual(points.map(p=>p.listens),[0,4]);
});
