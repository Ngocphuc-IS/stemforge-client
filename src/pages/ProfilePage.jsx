import { readCatalogView } from "../lib/navigation";
import NavigationIcon from "../components/NavigationIcon";
import "../catalog.css";
import FollowCard from "../components/FollowCard";
import { invalidateExploreTracks } from "../lib/exploreTracksCache";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { getToken } from "../lib/api";
import { fetchProfile, fetchProfileTracks } from "../lib/profileApi";
import MixFeedback from "../components/MixFeedback";
import UserAvatar from "../components/UserAvatar";
import EditProfileDialog from "../components/EditProfileDialog";
import TrackCard from "../components/TrackCard";
import Pagination from "../components/Pagination";
export default function ProfilePage({ userId, page }) {
  const auth = useAuth();
  const [view,setView]=useState(()=>readCatalogView());
  function chooseView(value){setView(value);try{localStorage.setItem("stemforge.catalogView",value);}catch{/* In-memory preference remains usable. */}}
  const [result, setResult] = useState(null), [nonce, setNonce] = useState(0), [editing, setEditing] = useState(false), [notice, setNotice] = useState(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const key = userId + ":" + page + ":" + nonce + ":" + auth.epoch;
  useEffect(() => {
    const controller = new AbortController(), token = getToken();
    Promise.all([fetchProfile(userId, controller.signal), fetchProfileTracks(userId, page, controller.signal)])
      .then(([profile, tracks]) => {
        if (!controller.signal.aborted && token === getToken()) setResult({ key, profile: profile.data, ...tracks });
      }).catch(error => {
        if (!controller.signal.aborted && token === getToken() && error.name !== "AbortError") setResult({ key, error: error.message, status: error.status });
      });
    return () => controller.abort();
  }, [userId, page, key]);
  const current = result?.key === key ? result : null, profile = current?.profile;
  const own = Boolean(profile?.isOwner && auth.status === "authed" && auth.user?._id === userId);
  const refresh = () => setNonce(value => value + 1);
  const last = Math.max(1, current?.pagination?.totalPages ?? 1);
  useEffect(() => {
    if (current?.pagination && page > last) window.location.replace("#/users/" + userId + "?page=" + last);
  }, [current, page, userId, last]);
  if (!current) return <section className="py-10" role="status"><div className="studio-skeleton rounded-2xl border border-line p-12">Loading profile...</div></section>;
  if (current.error) return <section className="py-10"><h1 className="text-2xl font-bold">{current.status === 404 ? "Profile not found" : "Could not open profile"}</h1><p role="alert" className="mt-3">{current.error}</p>
    {current.status !== 404 && <button className="profile-button mt-4" onClick={refresh}>Try again</button>}</section>;
  const joined = new Date(profile.createdAt);
  return <section className="profile-page uCatalog" data-view={view}>
    <header className="profile-hero">
      <div className="profile-art" aria-hidden="true"><span /><span /><span /><span /><span /></div>
      <div className="profile-identity">
        <UserAvatar user={profile} className="profile-avatar" />
        <div className="min-w-0"><p className="profile-eyebrow">{own ? "Your profile" : "StemForge creator"}</p>
          <h1>{profile.displayName}</h1><p className="profile-handle">@{profile.username}</p>
          <div className="profile-meta"><span>{current.pagination.total} {own ? (current.pagination.total===1?"track":"tracks") : (current.pagination.total===1?"public track":"public tracks")}</span>
            {!Number.isNaN(+joined) && <span>Joined {joined.toLocaleDateString("en", { month: "short", year: "numeric" })}</span>}</div>
        </div>
      </div>
      {<FollowCard key={userId+auth.epoch} userId={userId}/>}
      {profile.bio && <p className="profile-bio">{profile.bio}</p>}
      {own && <div className="profile-actions"><button className="profile-button profile-primary" onClick={() => { setNotice(null); setEditing(true); }}>Edit profile</button>
        <a className="profile-button" href="#/account">Account settings</a><a className="profile-button" href="#/my-tracks">Manage tracks</a></div>}
    </header>
    <MixFeedback feedback={notice} onDismiss={dismissNotice} />
    <div className="profile-tracks-heading"><div><h2>Tracks</h2><p>{own ? "Your public and private tracks." : "Public tracks."}</p></div>
      <div className="flex flex-wrap gap-2"><div className="uCatalog-view-switch" role="group" aria-label="Profile tracks view">{["list","grid"].map(value=><button key={value} type="button" aria-label={value==='list'?'List view':'Grid view'} aria-pressed={view===value} onClick={()=>chooseView(value)}><NavigationIcon name={value==='list'?'list':'grid'}/></button>)}</div>{own && <a className="profile-button" href="#/upload">Upload a Track</a>}<button className="profile-button" onClick={refresh}>Refresh</button></div></div>
    {current.data.length ? <div className="studio-track-grid uCatalog-results">{current.data.map(track =>
      <TrackCard key={track._id} track={track} catalog showVisibility={own} />)}</div> :
      <div className="profile-empty"><h3>{own ? "Your first Track starts here" : "No public Tracks yet"}</h3><p>{own ? "Upload one to four stems and share what you create." : "This creator has not shared any public Tracks."}</p>
        {own && <a className="profile-button profile-primary" href="#/upload">Upload stems</a>}</div>}
    <Pagination page={page} totalPages={current.pagination.totalPages} onChange={next => { window.location.hash = "#/users/" + userId + "?page=" + next; }} />
    {editing && own && <EditProfileDialog profile={profile} onClose={() => setEditing(false)}
      onRefresh={() => { setEditing(false); refresh(); }} onSaved={updated => { invalidateExploreTracks(); setEditing(false); setNotice({ message: "Profile updated." }); refresh(); auth.updatePublicProfile(updated); }} />}
  </section>;
}
