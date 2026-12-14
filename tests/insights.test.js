import test from 'node:test';
import assert from 'node:assert/strict';
import { chartModel, comparison, performanceRows, actionTracks, dailyCsv, chartsQuery } from '../src/lib/insights.js';
const rows=[{_id:'1',title:'Quiet [room]',listens:20,previousListens:4,isPublic:true},{_id:'2',title:'Low tide',listens:4,previousListens:10,isPublic:false},{_id:'3',title:'New release',listens:0,previousListens:0,isPublic:true}];
test('numeric axes include current and previous maxima with zero baseline and integer ticks',()=>{const model=chartModel([{day:'2026-12-13',listens:2,previousListens:37}]);assert.equal(model.ticks[0].value,0);assert.ok(model.ticks.at(-1).value>=37);assert.ok(model.ticks.every(t=>Number.isInteger(t.value)));assert.ok(model.points[0].y>model.points[0].previousY);});
test('zero activity retains a finite nonmisleading scale',()=>{const m=chartModel([{listens:0,previousListens:0}],undefined,300);assert.equal(m.points[0].y,m.base);assert.ok(m.ticks.length>1);assert.ok(m.points.every(p=>Number.isFinite(p.y)&&Number.isFinite(p.x)));});
test('listener chart uses daily distinct counts independently of listen totals',()=>{const m=chartModel([{listens:90,listeners:3,previousListeners:2}],'listeners');assert.equal(m.points[0].current,3);assert.equal(m.points[0].previous,2);});
test('zero previous values do not invent infinite growth',()=>{assert.equal(comparison(2,0),'New');assert.equal(comparison(0,0),'No change');assert.equal(comparison(5,10),'-50%');});
test('Track analysis literal search and sort supports increases and decreases without mutating input',()=>{assert.deepEqual(performanceRows(rows,'[room]','listens').map(r=>r._id),['1']);assert.equal(performanceRows(rows,'','growth')[0]._id,'1');assert.equal(performanceRows(rows,'','decline')[0]._id,'2');assert.deepEqual(rows.map(r=>r._id),['1','2','3']);});
test('data-derived actions select evidence-backed changes and never share a private Track',()=>{const a=actionTracks(rows);assert.equal(a.growing._id,'1');assert.equal(a.declining._id,'2');assert.equal(a.share._id,'3');assert.deepEqual(actionTracks([]),{growing:undefined,declining:undefined,share:undefined});});
test('daily CSV has dates and both metrics and prevents spreadsheet formula injection',()=>{const csv=dailyCsv([{day:'=malicious()',listens:2,listeners:1,previousDay:'2026-12-01',previousListens:1,previousListeners:1}]);assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes('"\'=malicious()"'));assert.ok(csv.includes('Unique listeners'));assert.equal(csv.split('\r\n').length,3);});
test('charts query encodes literal filters and preserves view and pagination',()=>{const url=new URL(chartsQuery({page:2,view:'rising',genre:'R&B',q:'[mix] +'}),'http://fixture.invalid');assert.equal(url.searchParams.get('q'),'[mix] +');assert.equal(url.searchParams.get('genre'),'R&B');assert.equal(url.searchParams.get('view'),'rising');assert.equal(url.searchParams.get('limit'),'12');});


test('chart count units distinguish one listen/listener from plural values', async () => {
 const { countLabel } = await import('../src/lib/insights.js');
 assert.equal(countLabel(1,'listen'),'1 listen');assert.equal(countLabel(2,'listen'),'2 listens');
 assert.equal(countLabel(1,'listener'),'1 listener');assert.equal(countLabel(0,'listener'),'0 listeners');
 assert.equal(countLabel(1250,'listen'),'1,250 listens');
});


test('charts query defaults to 30 days and preserves an explicit weekly choice',()=>{
  assert.equal(new URL(chartsQuery({}),'http://fixture.invalid').searchParams.get('days'),'30');
  const q=new URL(chartsQuery({days:7,page:2,view:'rising',q:'[mix]',genre:'R&B'}),'http://fixture.invalid').searchParams;
  assert.equal(q.get('days'),'7');assert.equal(q.get('page'),'2');assert.equal(q.get('view'),'rising');assert.equal(q.get('genre'),'R&B');assert.equal(q.get('q'),'[mix]');
});
test('a mismatched or unreadable period cannot be labelled as the requested chart',async()=>{
 const {confirmChartPeriod}=await import('../src/lib/insights.js');
 const monthly={period:{days:30},data:[]};assert.equal(confirmChartPeriod(monthly,30),monthly);
 assert.throws(()=>confirmChartPeriod({period:{days:7},data:[]},30),/period could not be confirmed/);
 assert.throws(()=>confirmChartPeriod({data:[]},30),/period could not be confirmed/);
});
