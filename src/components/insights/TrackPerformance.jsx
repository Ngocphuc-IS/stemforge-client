import { useState } from 'react';
import CoverArt from '../CoverArt';
import Pagination from '../Pagination';
import { comparison, number, performanceRows } from '../../lib/insights';
export default function TrackPerformance({ rows, total, selected, onAnalyze, onShare }) {
  const[query,setQuery]=useState(''),[sort,setSort]=useState('listens'),[page,setPage]=useState(1);
  const ordered=performanceRows(rows,query,sort),pages=Math.ceil(ordered.length/8),current=Math.min(page,Math.max(1,pages)),visible=ordered.slice((current-1)*8,current*8);
  return <section className="insight-panel performance-panel"><header className="insight-panel-title"><h2>Track performance</h2><div className="insight-table-filters"><label><span className="sr-only">Find your Track</span><input type="search" value={query} maxLength={100} placeholder="Find your Track" onChange={event=>{setQuery(event.target.value);setPage(1);}}/></label><label><span className="sr-only">Sort Track performance</span><select value={sort} onChange={event=>{setSort(event.target.value);setPage(1);}}><option value="listens">Most listened</option><option value="growth">Largest increase</option><option value="decline">Largest decrease</option></select></label></div></header>
    <div role="table" aria-label="Track performance" className="performance-table"><div role="row" className="performance-row performance-header">{['Track','Listens','Change','Listeners','Share','Actions'].map(label=><span key={label} role="columnheader">{label}</span>)}</div>
      {visible.map(track=><div key={track._id} role="row" className="performance-row" data-selected={selected===track._id}>
        <div role="cell" className="performance-identity"><CoverArt track={track} className="insight-cover"/><div><strong>{track.title}</strong><span>{track.isPublic?'Public':'Private'}</span></div></div>
        <div role="cell" data-label="Listens"><strong>{number(track.listens)}</strong></div>
        <div role="cell" data-label="Change" className="insight-change" data-direction={track.listens>=(track.previousListens??0)?'up':'down'}><strong>{comparison(track.listens,track.previousListens??0)}</strong><small>{(track.delta??track.listens-(track.previousListens??0))>0?'+':''}{number(track.delta??track.listens-(track.previousListens??0))}</small></div>
        <div role="cell" data-label="Listeners">{number(track.listeners)}</div>
        <div role="cell" data-label="Share">{total?Math.round(track.listens/total*100):0}%</div>
        <div role="cell" className="performance-actions"><button className="insight-text-button" onClick={()=>onAnalyze(track._id)} aria-label={'Analyze '+track.title}>Analyze</button><a href={'#/tracks/'+track._id} aria-label={'Open mixer for '+track.title}>Mixer &#8599;</a>{track.isPublic&&<button className="insight-text-button" onClick={()=>onShare(track)} aria-label={'Share '+track.title}>Share</button>}</div>
      </div>)}
    </div>{!ordered.length&&<p className="insight-empty">No matching Tracks.</p>}<Pagination page={current} totalPages={pages} onChange={setPage}/>
  </section>;
}
