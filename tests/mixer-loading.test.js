import { test } from "node:test";
import assert from "node:assert/strict";
import { MixerEngine } from "../src/audio/MixerEngine.js";
class Context {
 sampleRate=8000;currentTime=0;state="running";scheduled=[];
 createGain(){return {gain:{value:0,setTargetAtTime(v){this.value=v}},connect(){},disconnect(){}}}
 createBuffer(channels,length,rate){const data=Array.from({length:channels},()=>new Float32Array(length));return {duration:length/rate,length,sampleRate:rate,numberOfChannels:channels,getChannelData:i=>data[i],copyToChannel:(a,i)=>data[i].set(a)}}
 async decodeAudioData(data){return this.createBuffer(1,new Uint8Array(data)[0]*8000,8000)}
 createBufferSource(){const c=this;return {connect(){},disconnect(){},stop(){},start(at,offset){c.scheduled.push({at,offset})}}}
 async close(){this.state="closed"}
}
const bytes=()=>new Uint8Array([20,0,0,0]).buffer;
async function engine(t,fetcher){
 const old=globalThis.window;globalThis.window={AudioContext:Context};t.mock.method(globalThis,"fetch",fetcher);
 const mixer=new MixerEngine();t.after(()=>{mixer.destroy();globalThis.window=old});return mixer;
}
const sources=[{id:"a",name:"Drums",url:"https://fixture.invalid/a"},{id:"b",name:"Vocals",url:"https://fixture.invalid/b"}];
test("stream progress exposes real received bytes, decode and ready states without changing order",async t=>{
 const states=[];
 const mixer=await engine(t,async()=>({ok:true,headers:new Headers({"content-length":"4"}),body:new ReadableStream({start(c){c.enqueue(new Uint8Array([20,0]));c.enqueue(new Uint8Array([0,0]));c.close()}})}));
 mixer.subscribe(()=>states.push(mixer.getSnapshot()));
 await mixer.load(sources);assert.equal(mixer.duration,20);assert.deepEqual(mixer.getSnapshot().stems.map(s=>s.id),["a","b"]);
 assert.ok(states.some(s=>s.loadingStems.some(row=>row.loadedBytes>0&&row.phase==="loading")));
 assert.ok(states.some(s=>s.loadingStems.some(row=>row.phase==="decoding")));
 assert.ok(mixer.getSnapshot().loadingStems.every(row=>row.phase==="ready"&&row.loadedBytes===4));
 const initial=states.find(s=>s.loadingStems.length);assert.equal(initial.loadingStems[0].loadedBytes,0);
});
test("retry only downloads the failed stem and preserves successful buffer/gains/solo/position",async t=>{
 const calls={a:0,b:0};let fail=true;
 const mixer=await engine(t,async url=>{const key=url.slice(-1);calls[key]++;return key==="b"&&fail?{ok:false,status:503}:{ok:true,arrayBuffer:async()=>bytes()}});
 await mixer.load(sources);const original=mixer.stems[0].buffer;
 mixer.setVolume("a",.3);mixer.toggleMute("a");mixer.toggleSolo("b");mixer.setMasterVolume(.6);mixer.seek(5);await mixer.play();
 fail=false;assert.equal(await mixer.retryStem("b"),true);
 assert.deepEqual(calls,{a:1,b:2});assert.equal(mixer.stems[0].buffer,original);assert.equal(mixer.getSnapshot().playing,false);
 assert.equal(mixer.currentTime,5);assert.equal(mixer.getSnapshot().masterVolume,.6);assert.equal(mixer.getSnapshot().stems[0].muted,true);
 assert.equal(mixer.getSnapshot().stems[1].solo,true);assert.equal(mixer.getSnapshot().stems[1].error,null);
 await mixer.play();const last=mixer.ctx.scheduled.slice(-2);assert.equal(last[0].at,last[1].at);assert.equal(last[0].offset,last[1].offset);
});
test("duplicate retry is blocked; failed retry is recoverable and Play stays paused while retrying",async t=>{
 let phase=0,release;
 const mixer=await engine(t,async url=>url.endsWith("a")?{ok:true,arrayBuffer:async()=>bytes()}:
  phase===0?{ok:false,status:500}:{ok:true,arrayBuffer:()=>new Promise(resolve=>{release=()=>resolve(bytes())})});
 await mixer.load(sources);phase=1;const retry=mixer.retryStem("b");await new Promise(resolve=>setImmediate(resolve));
 assert.equal(await mixer.retryStem("b"),false);await mixer.play();assert.equal(mixer.playing,false);
 release();assert.equal(await retry,true);assert.deepEqual(mixer.getSnapshot().retrying,[]);
});
test("destroy during a retry ignores its decode result and does not create gain on a destroyed context",async t=>{
 let phase=0,release;
 const mixer=await engine(t,async url=>url.endsWith("a")?{ok:true,arrayBuffer:async()=>bytes()}:
  phase===0?{ok:false,status:500}:{ok:true,arrayBuffer:()=>new Promise(resolve=>{release=()=>resolve(bytes())})});
 await mixer.load(sources);phase=1;const retry=mixer.retryStem("b");await new Promise(resolve=>setImmediate(resolve));
 mixer.destroy();release();assert.equal(await retry,false);assert.equal(mixer.ctx,null);assert.deepEqual([...mixer.retryAbort.keys()],[]);
});
test("switching Track while retrying discards old result and keeps new audio untouched",async t=>{
 let phase=0,release;
 const mixer=await engine(t,async url=>url.endsWith("b")?(phase?{ok:true,arrayBuffer:()=>new Promise(resolve=>{release=()=>resolve(bytes())})}:{ok:false,status:500}):{ok:true,arrayBuffer:async()=>bytes()});
 await mixer.load(sources);phase=1;const retry=mixer.retryStem("b");await new Promise(resolve=>setImmediate(resolve));
 await mixer.load([{id:"new",name:"New source",url:"https://fixture.invalid/new"}]);release();assert.equal(await retry,false);
 assert.deepEqual(mixer.getSnapshot().stems.map(s=>s.id),["new"]);assert.equal(mixer.duration,20);
});
test("missing Content-Length stays indeterminate and an all-failed load can recover one stem",async t=>{
 let fail=true;const mixer=await engine(t,async()=>fail?{ok:false,status:404}:{ok:true,arrayBuffer:async()=>bytes()});
 await mixer.load(sources);assert.equal(mixer.duration,0);fail=false;await mixer.retryStem("a");
 assert.equal(mixer.duration,20);assert.equal(mixer.getSnapshot().loadingStems[0].totalBytes,null);assert.ok(mixer.getSnapshot().stems[1].error);
});

test("retry restores the original saved loop once the missing longest stem arrives",async t=>{
 let fail=true;
 const mixer=await engine(t,async url=>url.endsWith("b")&&fail?{ok:false,status:503}:{ok:true,arrayBuffer:async()=>new Uint8Array([url.endsWith("a")?10:20,0]).buffer});
 const mix={masterVolume:.6,stems:new Map([["a",{volume:.3,muted:false,solo:false}],["b",{volume:.7,muted:false,solo:false}]]),loop:{start:15,end:18,enabled:true}};
 await mixer.load(sources,mix);assert.equal(mixer.getSnapshot().loop.enabled,false);
 fail=false;await mixer.retryStem("b");assert.equal(mixer.getSnapshot().loop.start,15);assert.equal(mixer.getSnapshot().loop.end,18);
 assert.equal(mixer.getSnapshot().loop.enabled,true);assert.equal(mixer.currentTime,15);assert.equal(mixer.playing,false);
});
test("retry never overwrites gain or loop edits made after partial saved-mix restoration",async t=>{
 let fail=true;
 const mixer=await engine(t,async url=>url.endsWith("b")&&fail?{ok:false,status:503}:{ok:true,arrayBuffer:async()=>new Uint8Array([url.endsWith("a")?10:20,0]).buffer});
 const mix={masterVolume:.6,stems:new Map([["a",{volume:.3,muted:false,solo:false}],["b",{volume:.7,muted:false,solo:false}]]),loop:{start:15,end:18,enabled:true}};
 await mixer.load(sources,mix);mixer.setMasterVolume(.8);mixer.setLoopStart(2);mixer.setLoopEnd(8);mixer.setLoopEnabled(true);
 fail=false;await mixer.retryStem("b");assert.equal(mixer.getSnapshot().masterVolume,.8);assert.deepEqual(mixer.getSnapshot().loop,{start:2,end:8,enabled:true});
});
test("a failed retry releases its lock and permits another deliberate attempt",async t=>{
 let fail=true;const mixer=await engine(t,async url=>url.endsWith("b")&&fail?{ok:false,status:503}:{ok:true,arrayBuffer:async()=>bytes()});
 await mixer.load(sources);assert.equal(await mixer.retryStem("b"),false);assert.deepEqual(mixer.getSnapshot().retrying,[]);assert.equal(mixer.getSnapshot().loadingStems[1].phase,"error");
 fail=false;assert.equal(await mixer.retryStem("b"),true);assert.equal(mixer.getSnapshot().stems[1].error,null);
});
