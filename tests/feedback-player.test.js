import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedbackStore } from '../src/lib/feedbackStore.js';
import { createActivePlayer, canRetainMixer } from '../src/lib/activePlayer.js';
test('feedback: duplicate results coalesce rather than stacking',()=>{const s=createFeedbackStore();const id=s.push({message:'Saved'});assert.equal(s.push({message:'Saved'}),id);assert.equal(s.getSnapshot().length,1);});
test('feedback: transient stack is capped at three',()=>{const s=createFeedbackStore();for(let i=0;i<8;i++)s.push({message:String(i)});assert.deepEqual(s.getSnapshot().map(x=>x.message),['5','6','7']);});
test('feedback: manual copy survives pressure',()=>{const s=createFeedbackStore();s.push({message:'Copy this link',copyLink:'https://example.invalid/mix'});for(let i=0;i<8;i++)s.push({message:String(i)});assert.equal(s.getSnapshot()[0].message,'Copy this link');});
test('feedback: keyboard-focused toast is not evicted',()=>{const s=createFeedbackStore();const id=s.push({message:'Focused'});s.protect(id,true);for(let i=0;i<8;i++)s.push({message:String(i)});assert.equal(s.getSnapshot()[0].id,id);});
test('feedback: account boundary clears private messages',()=>{const s=createFeedbackStore();s.setScope(1);s.push({message:'Account A mix saved'});s.setScope(2);assert.deepEqual(s.getSnapshot(),[]);s.push({message:'B'});s.setScope(2);assert.equal(s.getSnapshot().length,1);});
test('feedback: subscription and cleanup are balanced',()=>{const s=createFeedbackStore();let count=0;const off=s.subscribe(()=>count++);const id=s.push({message:'Saved'});s.dismiss(id);off();s.push({message:'Next'});assert.equal(count,2);});
function engine(){let value={playing:false},listeners=new Set();return{listeners,getSnapshot:()=>value,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},play(){value={playing:true};listeners.forEach(fn=>fn());}};}
test('player: one engine keeps live state while its owner is attached',()=>{const s=createActivePlayer(),e=engine();const off=s.attach(e,{_id:'one'},1,'#/tracks/one');e.play();assert.equal(s.getSnapshot().state.playing,true);assert.equal(s.getSnapshot().engine,e);off();assert.equal(s.getSnapshot(),null);assert.equal(e.listeners.size,0);});
test('player: late cleanup from previous Track cannot clear the new player',()=>{const s=createActivePlayer(),a=engine(),b=engine();const off=s.attach(a,{_id:'a'},1,'a');s.attach(b,{_id:'b'},1,'b');off();a.play();assert.equal(s.getSnapshot().engine,b);assert.equal(a.listeners.size,0);});
test('player: clear detaches session callbacks',()=>{const s=createActivePlayer(),e=engine();s.attach(e,{_id:'a'},1,'a');s.clear();e.play();assert.equal(s.getSnapshot(),null);assert.equal(e.listeners.size,0);});

test('player retention rejects old-account, old-Track and unfinished sessions',()=>{const p={scope:1,track:{_id:'a'},state:{status:'ready'}};assert.equal(canRetainMixer(p,{trackId:'a'},1),true);assert.equal(canRetainMixer(p,{trackId:'a'},2),false);assert.equal(canRetainMixer(p,{trackId:'b'},1),false);assert.equal(canRetainMixer({...p,state:{status:'loading'}},{trackId:'a'},1),false);});
