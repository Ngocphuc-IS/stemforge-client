// Lucian UX/UI Prompt #054 - MIT (c) 2026 Seokwoooo - https://lucianlabs.dev/uxui-prompt/#054
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { communityRequest } from "../lib/communityApi";
import { loginHref } from "../auth/next";
import { feedbackStore } from "../lib/feedbackStore";
import { publicName } from "../lib/publicName";
export default function FollowCard({ userId }) {
  const auth = useAuth(), request = useOwnerRequest();
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy,setBusy] = useState(false), [people,setPeople] = useState(null);
  const locked=useRef(false),button=useRef(null);
  const [ink,setInk]=useState(null);
  useEffect(() => {
    const {signal,stale}=request();
    communityRequest('users/'+userId, {signal,auth:'optional'}).then(result => { if (!stale()) setData(result.data); })
      .catch(failure => { if(!stale())setError(failure.message); });
  }, [userId, request]);
  async function toggle(event) {
    const rect=button.current?.getBoundingClientRect();
    if(rect){const x=event.detail?event.clientX-rect.left:rect.width/2,y=event.detail?event.clientY-rect.top:rect.height/2;setInk({id:performance.now(),x,y,scale:Math.hypot(rect.width,rect.height)/10});}
    if (locked.current || !data || auth.status !== 'authed') return;
    locked.current=true;setBusy(true);setError('');const {signal,stale}=request();
    try { const result=await communityRequest('users/'+userId+'/follow',{method:data.isFollowing?'DELETE':'PUT',signal});
      if(stale())return;setData(result.data);setPeople(null);feedbackStore.push({message:result.data.isFollowing?'Following creator.':'Unfollowed creator.'});
    } catch(failure){if(!stale())setError(failure.message);}finally{if(!stale()){locked.current=false;setBusy(false);}}
  }
  async function showPeople(kind, page=1) {
    if(locked.current)return;
    const {signal,stale}=request();setError('');
    try{const result=await communityRequest('users/'+userId+'/'+kind+'?page='+page+'&limit=12',{signal,auth:'optional'});if(!stale())setPeople(previous=>({kind,data:page>1&&previous?.kind===kind?[...previous.data,...result.data]:result.data,pagination:result.pagination}));}
    catch(failure){if(!stale())setError(failure.message);}
  }
  return <div className="u054-follow">
    {auth.user?._id !== userId && (auth.status==='authed' ? <button ref={button} className="u054-primary" aria-label={data?.isFollowing?"Following":"Follow"} aria-pressed={Boolean(data?.isFollowing)} disabled={busy||!data} onClick={toggle}>{ink&&<span key={ink.id} className="u054-ink" aria-hidden="true" style={{left:ink.x,top:ink.y,'--ink-scale':ink.scale}} onAnimationEnd={()=>setInk(null)}/>}<span className="u054-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M2 22v-3a7 7 0 0 1 14 0v3"/>{data?.isFollowing?<path d="m16 11 3 3 4-6"/>:<path d="M19 8v8m-4-4h8"/>}</svg>{busy?'Saving...':data?.isFollowing?'Following':'Follow'}</span></button> : <a className="profile-button" href={loginHref()}>Log in to follow</a>)}
    <button onClick={() => showPeople('followers')} disabled={!data||busy}><strong key={'f'+data?.followers}>{data?.followers??'—'}</strong> {data?.followers===1?'follower':'followers'}</button>
    <button onClick={() => showPeople('following')} disabled={!data||busy}><strong>{data?.following??'—'}</strong> following</button>
    {error && <p role="alert">{error}</p>}
    {people && <div className="u054-people" aria-label={people.kind}>{people.data.length ? people.data.map(person => <a key={person._id} className="u054-person" href={'#/users/'+person._id}>{publicName(person)}</a>) : <p>No {people.kind} yet.</p>}{people.pagination?.page<people.pagination?.totalPages && <button onClick={()=>showPeople(people.kind,people.pagination.page+1)}>Load more</button>}<button onClick={() => setPeople(null)} aria-label="Close people list">×</button></div>}
  </div>;
}
