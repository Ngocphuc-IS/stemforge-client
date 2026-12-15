import { useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { communityRequest } from "../lib/communityApi";
import TrackCard from "./TrackCard";
import Pagination from "./Pagination";
export default function FollowingFeed() {
  const {epoch}=useAuth();
  return <Feed key={epoch}/>;
}
function Feed(){
  const {status}=useAuth(),request=useOwnerRequest();
  const [open,setOpen]=useState(false),[page,setPage]=useState(1),[nonce,setNonce]=useState(0),[view,setView]=useState(null);
  const key=page+':'+nonce;
  useEffect(()=>{
    if(!open||status!=='authed')return;
    const {signal,stale}=request();
    communityRequest('tracks/following?page='+page+'&limit=12',{signal}).then(result=>{if(!stale()){const last=Math.max(1,result.pagination.totalPages);if(page>last)setPage(last);else setView({...result,key});}})
      .catch(error=>{if(!stale())setView({error:error.message,key});});
  },[page,nonce,open,status,request,key]);
  const current=view?.key===key?view:null;
  if(status!=='authed')return null;
  return <section className="uCommunity-following"><button className="profile-button" aria-expanded={open} onClick={()=>{setOpen(!open);setNonce(n=>n+1);}}>Following{open?' −':' +'}</button>
    {open&&<div className="mt-4"><h2>From creators you follow</h2>{!current?<p role="status">Loading...</p>:current.error?<div role="alert"><p>{current.error}</p><button onClick={()=>setNonce(n=>n+1)}>Retry</button></div>:<>
      {!current.data.length?<p>No public tracks yet. Follow a creator to get started.</p>:<div className="studio-track-grid uCatalog-results">{current.data.map(track=><TrackCard key={track._id} track={track} catalog/>)}</div>}
      <Pagination page={page} totalPages={current.pagination.totalPages} onChange={setPage}/></>}</div>}
  </section>;
}
