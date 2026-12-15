import MixFeedback from "../components/MixFeedback";
import SegmentedControl from "../components/menus/SegmentedControl";
import AnimatedNumber from "../components/menus/AnimatedNumber";
import { useEffect, useState, useRef } from "react";
import { useAuth } from "../auth/useAuth";
import { loginHref } from "../auth/next";
import { apiFetch, getToken } from "../lib/api";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { publicName } from "../lib/publicName";
import { number, changeLabel, comparison, actionTracks, dailyCsv, chartsQuery, countLabel, DEFAULT_CHART_DAYS, confirmChartPeriod } from "../lib/insights";
import { subscribeInsightRefresh } from "../lib/insightRefresh";
import CoverArt from "../components/CoverArt";
import LikeButton from "../components/LikeButton";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import ListeningChart from "../components/insights/ListeningChart";
import TrackPerformance from "../components/insights/TrackPerformance";
import "../insights.css";

function InsightNavigation({ charts }) {
  return <nav className="insight-tabs" aria-label="Listening insights">
    <a href="#/charts" aria-current={charts ? 'page' : undefined}>Top Tracks</a>
    <a href="#/dashboard" aria-current={!charts ? 'page' : undefined}>Creator dashboard</a>
  </nav>;
}

function Metric({ label, value, caption, icon, history }) {
  return <article className="insight-metric"><div><span>{label}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={icon}/></svg></div><strong><AnimatedNumber value={value} history={history} metricKey={label}/></strong>{caption&&<p>{caption}</p>}</article>;
}
function Insights({ charts }) {
  const numberHistory=useRef(new Map());
  const [help,setHelp]=useState(false),[days,setDays]=useState(charts?DEFAULT_CHART_DAYS:7),[page,setPage]=useState(1),[nonce,setNonce]=useState(0),[result,setResult]=useState(null);
  const [selected,setSelected]=useState(''),[metric,setMetric]=useState('listens'),[view,setView]=useState('popular'),[genre,setGenre]=useState(''),[search,setSearch]=useState(''),[q,setQ]=useState(''),[genres,setGenres]=useState([]),[notice,setNotice]=useState('');
  const mounted=useRef(true),shareRun=useRef(0),chartPanel=useRef(null),requestBusy=useRef(false);
  const begin=useOwnerRequest(),key=JSON.stringify([charts,days,page,selected,view,genre,q]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  useEffect(()=>{
    if(!charts)return;
    const ctrl=new AbortController();let obsolete=false;
    apiFetch('/api/tracks/filters',{signal:ctrl.signal,auth:'optional'}).then(json=>{if(!obsolete)setGenres(json.data.genres);}).catch(()=>{});
    return()=>{obsolete=true;ctrl.abort();};
  },[charts]);
  useEffect(()=>subscribeInsightRefresh(()=>{if(!requestBusy.current)setNonce(n=>n+1);}),[]);
  useEffect(()=>{
    const request=begin();let obsolete=false;
    requestBusy.current=true;
    const path=charts?chartsQuery({page,view,genre,q,days}):'/api/insights/mine?days='+days+(selected?'&trackId='+selected:'');
    apiFetch(path,{signal:request.signal,auth:charts?'optional':'required'}).then(json=>{
      if(!obsolete&&!request.stale())setResult({key,...(charts?confirmChartPeriod(json,days):json)});
    }).catch(error=>{if(!obsolete&&!request.stale()&&error.name!=='AbortError')setResult(previous=>previous?.key===key&&previous.data?{...previous,refreshError:error.message}:{key,error:error.message});}).finally(()=>{if(!obsolete)requestBusy.current=false;});
    return()=>{obsolete=true;};
  },[key,nonce,charts,days,page,selected,view,genre,q,begin]);
  const current=result?.key===key?result:null,data=current?.data??(!charts&&!current?result?.data:undefined),summary=!charts&&data?.summary;
  const rows=data?.trackPerformance??[],actions=actionTracks(rows),options=charts?[]:(result?.data?.trackPerformance??[]);
  function analyze(id){setSelected(id);chartPanel.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
  async function share(track){const mine=++shareRun.current,token=getToken();try{await navigator.clipboard.writeText(new URL('#/tracks/'+track._id,location.href).href);if(mounted.current&&mine===shareRun.current&&token===getToken())setNotice({message:'Track link copied.'});}catch{if(mounted.current&&mine===shareRun.current&&token===getToken())setNotice({message:'Could not copy the link. Open the mixer and copy its address.',tone:'error'});}}
  function exportData(){const url=URL.createObjectURL(new Blob([dailyCsv(data.daily)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='stemforge-listening-'+days+'-days'+(selected?'-'+selected:'')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),0);}
  return <section className="insights-page u047-insights">
    <header className="insights-heading"><h1>{charts?'Find your next repeat.':'Your sound, in numbers.'}</h1><div className="insight-heading-actions"><button className="profile-button insight-help-button" type="button" aria-label="About listening stats" title="About listening stats" aria-haspopup="dialog" onClick={()=>setHelp(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></svg></button><button className="profile-button" onClick={()=>setNonce(n=>n+1)}>Refresh</button>{!charts&&<a className="profile-button profile-primary" href="#/upload">Upload a Track &#8599;</a>}</div></header>
    <InsightNavigation charts={charts}/>
    {!charts&&<div className="insight-toolbar"><label>Track<select aria-label="Analyze Track" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">All your Tracks</option>{options.map(row=><option key={row._id} value={row._id}>{row.title}{row.isPublic?'':' (private)'}</option>)}{selected&&!options.some(row=>row._id===selected)&&<option value={selected}>Selected Track</option>}</select></label><SegmentedControl label="Statistics period" value={days} options={[7,30].map(n=>({value:n,label:`Last ${n} days`}))} onChange={setDays}/></div>}
    {charts&&<div className="insight-toolbar"><SegmentedControl label="Chart period" value={days} options={[30,7].map(n=>({value:n,label:`Last ${n} days`}))} onChange={n=>{setDays(n);setPage(1);}}/></div>}
    {charts&&<div className="insight-discovery-controls"><div className="insight-period-buttons" role="group" aria-label="Chart view">{['popular','rising'].map(v=><button key={v} aria-pressed={view===v} onClick={()=>{setView(v);setPage(1);}}>{v==='popular'?'Most listened':'Rising Tracks'}</button>)}</div><form onSubmit={e=>{e.preventDefault();setQ(search.trim());setPage(1);}}><label><span className="sr-only">Search chart by title</span><input type="search" maxLength={100} placeholder="Search by title" value={search} onChange={e=>setSearch(e.target.value)}/></label><button className="profile-button" type="submit">Search</button></form><label><span className="sr-only">Filter chart by genre</span><select aria-label="Filter chart by genre" value={genre} onChange={e=>{setGenre(e.target.value);setPage(1);}}><option value="">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}</select></label>{(genre||q)&&<button className="insight-text-button" onClick={()=>{setGenre('');setQ('');setSearch('');setPage(1);}}>Clear filters</button>}</div>}
    {!current&&!summary&&<div role="status" aria-busy="true" className="insight-loading"><span className="studio-skeleton"/><span className="studio-skeleton"/><span className="studio-skeleton"/><p>Gathering listening insights...</p></div>}
    {current?.refreshError&&<p role="status" className="insight-refresh-error">Could not refresh. Showing the last update. <button className="insight-text-button" onClick={()=>setNonce(n=>n+1)}>Retry</button></p>}
    {current?.error&&<div className="insight-empty" role="alert"><h2>Could not load insights</h2><p>{current.error}</p><button className="profile-button" onClick={()=>setNonce(n=>n+1)}>Try again</button>{selected&&<button className="profile-button" onClick={()=>setSelected('')}>Show all your Tracks</button>}</div>}
    {summary&&<>
      {!current&&<p role="status" className="insight-updating">Updating chart...</p>}
      {data.scope&&<div className="insight-scope"><span>Analyzing <strong>{data.scope.title}</strong></span><button className="insight-text-button" onClick={()=>setSelected('')}>Show all Tracks</button></div>}
      <div className="insight-metrics">
        <Metric history={numberHistory} label="Qualified listens" value={summary.listens} caption={changeLabel(summary.listens,summary.previousListens)} icon="M4 13v-2m5 7V6m5 15V3m5 13V8"/>
        <Metric history={numberHistory} label="Unique listeners" value={summary.listeners} caption={number(summary.returningListeners)+' also listened in the previous period'} icon="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m11 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
        <Metric history={numberHistory} label="Current likes" value={summary.likes} caption={data.scope?'Selected Track':'Across your catalogue'} icon="M12 20 3.5 11.5a5 5 0 0 1 8.5-5 5 5 0 0 1 8.5 5Z"/>
        <Metric history={numberHistory} label="Your catalogue" value={summary.tracks} caption={number(summary.publicTracks)+' public / '+number(summary.privateTracks)+' private'} icon="M9 18V5l12-2v13M9 5l12-2M5 21c2.2 0 4-1.3 4-3s-1.8-3-4-3-4 1.3-4 3 1.8 3 4 3Zm12-2c2.2 0 4-1.3 4-3s-1.8-3-4-3-4 1.3-4 3 1.8 3 4 3Z"/>
      </div>
      <section className="insight-panel insight-activity" aria-busy={!current} ref={chartPanel}><div className="insight-panel-title"><h2>Listening activity</h2><div className="insight-chart-tools"><div className="insight-period-buttons" role="group" aria-label="Chart metric">{['listens','listeners'].map(m=><button key={m} aria-pressed={metric===m} onClick={()=>setMetric(m)}>{m==='listens'?'Listens':'Listeners'}</button>)}</div><button className="profile-button" onClick={exportData}>Export CSV</button></div></div><ListeningChart daily={data.daily} metric={metric}/></section>
      {rows.length>0&&<section className="insight-next-actions" aria-label="Actions from your data">
        {actions.growing&&<article><span className="insight-action-label">Gaining momentum</span><h2>{actions.growing.title}</h2><p><strong>+{number(actions.growing.delta)}</strong> listens vs previous period</p><button className="insight-text-button" onClick={()=>analyze(actions.growing._id)}>Analyze growth &#8599;</button></article>}
        {actions.declining&&<article><span className="insight-action-label">Worth a closer look</span><h2>{actions.declining.title}</h2><p><strong>{number(actions.declining.delta)}</strong> listens vs previous period</p><button className="insight-text-button" onClick={()=>analyze(actions.declining._id)}>Compare daily activity &#8599;</button></article>}
        {actions.share&&<article><span className="insight-action-label">Bring listeners to your sound</span><h2>{actions.share.title}</h2><p>{number(actions.share.listens)} listens this period</p><button className="insight-text-button" onClick={()=>share(actions.share)}>Copy Track link &#8599;</button></article>}
      </section>}
      {rows.length?<TrackPerformance rows={rows} total={summary.catalogueListens} selected={selected} onAnalyze={analyze} onShare={share}/>:<div className="insight-empty"><h2>Your first release starts here.</h2><a href="#/upload" className="profile-button">Upload stems</a></div>}
      {data.selectionOptionsTruncated&&<p className="insight-data-note">Showing the top 1,000 Tracks. Catalogue totals include all your Tracks.</p>}
    </>}
    {charts&&Array.isArray(data)&&<section className="insight-panel insight-chart-list"><header className="insight-panel-title"><div><h2>{view==='rising'?'Gaining momentum':(days===30?"Monthly rotation":"Weekly rotation")}</h2><span className="insight-data-note">Last {days} days{genre?' / '+genre:''}</span></div>{page===1&&data.length>0&&<a className="profile-button profile-primary" href={'#/tracks/'+data[0].track._id}>Open #1 in mixer &#8599;</a>}</header>
      {!data.length?<div className="insight-empty"><h3>No Tracks in this chart yet.</h3><p>{view==='rising'?'Rising Tracks need growing activity from at least two listeners.':'Try another filter or discover a new Track.'}</p><a href="#/explore" className="profile-button">Explore Tracks &#8599;</a></div>:data.map(row=>{const{rank,listens,track,previousRank,popularRank}=row,movement=previousRank==null?'New':previousRank>popularRank?'Up '+(previousRank-popularRank):previousRank<popularRank?'Down '+(popularRank-previousRank):'No change';return <article key={track._id} className="insight-ranking-row"><div className="insight-rank"><strong>{String(rank).padStart(2,'0')}</strong><small title={`Popularity rank compared with the previous ${days} days`}>{movement}</small></div><a href={'#/tracks/'+track._id} aria-label={'Open mixer for '+track.title}><CoverArt track={track} className="insight-cover"/></a><div className="insight-track-title"><a href={'#/tracks/'+track._id}><strong>{track.title}</strong></a><a className="insight-artist" href={'#/users/'+track.artistId}>{publicName(track.artist)}</a><span>{track.genre} &middot; {track.bpm} BPM &middot; {track.key} &middot; {track.stems.length} stems</span></div><div className="insight-ranking-numbers" title="Qualified listens: once per account, Track and UTC day, including your own public Tracks."><div className="insight-listen-count"><strong>{number(listens)}</strong><span>{listens===1?'listen':'listens'}</span></div><small>{countLabel(row.listeners??0,'listener')}</small>{row.previousListens>0&&<span className="insight-change" data-direction={row.delta>=0?'up':'down'}>{comparison(listens,row.previousListens)}<span className="sr-only"> versus the previous {days} days</span></span>}</div><LikeButton compact trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount}/></article>;})}
      <Pagination page={page} totalPages={current.pagination.totalPages} onChange={setPage}/>
    </section>}
    <MixFeedback feedback={notice || null} onDismiss={()=>setNotice('')}/>
    {help&&<Modal title="About listening stats" onClose={()=>setHelp(false)}><div className="insight-stats-help"><p>A listen counts after 30 audible seconds in the mixer, or 80% of a shorter Track. Each signed-in account contributes once per Track per UTC day. Previews do not count. Your own public Tracks can count once per day too.</p><p>Unique listeners count distinct accounts across the selected period. Daily listener values cannot be added to obtain that total. Returning listeners were active in both periods.</p><p>Solid line: selected period. Dashed line: previous period. Today is partial. Current likes and catalogue counts are snapshots.</p><p>Track share is its proportion of your catalogue's qualified listens. Use Analyze to compare a Track, or Share to invite listeners; changes alone do not explain why activity changed.</p><p>Charts default to the last 30 UTC dates, including today, compared with the preceding 30 dates. This is a rolling period, not a calendar month. You can also select 7 days.</p><p>Rising ranks positive listen growth, with at least 3 listens and 2 listeners. Movement compares popularity positions within the same filters, not positions on the Rising list.</p><button className="profile-button" onClick={()=>setHelp(false)}>Close</button></div></Modal>}
  </section>;
}
export default function InsightsPage({charts=false}) {
  const{status,epoch}=useAuth();
  if(!charts&&status!=='authed')return <section className="insights-page insight-empty"><h1>Creator dashboard</h1><InsightNavigation charts={false}/><p>{status==='checking'?'Checking your session...':'Log in to see the listening activity on your own Tracks.'}</p>{status!=='checking'&&<a href={loginHref()} className="profile-button profile-primary">Log in</a>}</section>;
  return <Insights key={String(charts)+epoch} charts={charts}/>;
}
