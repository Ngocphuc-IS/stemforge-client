import { activePlayer } from "../lib/activePlayer";
import { useListeningCredit } from "../hooks/useListeningCredit";
import { publicName } from "../lib/publicName";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchTrack, getToken } from "../lib/api";
import { useMixer } from "../hooks/useMixer";
import MixerPanel from "../components/MixerPanel";
import LikeButton from "../components/LikeButton";
import PlaybackArtwork from "../components/PlaybackArtwork";
import { useTrackRoom } from "../hooks/useTrackRoom";
import StemDownloads from "../components/StemDownloads";
import TrackComments from "../components/TrackComments";
import MixFeedback from "../components/MixFeedback";
import SaveMixButton from "../components/SaveMixButton";
import { fetchSavedMix, readSavedMix } from "../lib/savedMixApi";
import { savedSnapshotToMix, snapshotFromMixer, hasMixChanges } from "../lib/savedMix";
import { ApiError } from "../lib/api";
import ShareMixButton from "../components/ShareMixButton";
import { ListeningColumns, RelatedTracks, useListeningCatalog } from "../components/ListeningColumns";
import { decodeSharedMix } from "../lib/sharedMix";
import { withDemoStemLabels } from "../lib/demoTrack";
import { useAuth } from "../auth/useAuth";
import { listeningSession } from "../lib/listeningSession";

function Chip({ children }) {
  return <span className="rounded-sm border border-line px-2.5 py-1 text-xs tracking-wide text-ink">{children}</span>;
}

function BackLink() {
  return (
    <a href="#/explore" className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-graphite hover:text-ink">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m15 18-6-6 6-6" />
      </svg>
      Back to Explore
    </a>
  );
}

export default function TrackDetailPage({ trackId, mixToken = null, resume = false, savedMixId = null, active = true }) {
  const { epoch } = useAuth();
  const [view, setView] = useState({ status: "loading", track: null, error: null });
  const remember = useCallback(currentEngine => {
    if (view.status === "success") listeningSession.save(epoch, view.track, currentEngine);
  }, [epoch, view]);
  const { engine, state } = useMixer(remember);
  const sharedMix = useMemo(() => decodeSharedMix(mixToken), [mixToken]);
  const [nonce, setNonce] = useState(0);
  const currentMix = snapshotFromMixer(state);
  const mixDirty = hasMixChanges(currentMix, view.savedMix?.snapshot);
  useEffect(() => {
    if (!mixDirty || !getToken()) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [mixDirty]);
  const [feedback, setFeedback] = useState(null);
  const dismissFeedback = useCallback(() => setFeedback(null), []);
  const membership = useRef({ generation: 0, abort: null, timer: null, busy: false, alive: false });
  const [membershipRevision, setMembershipRevision] = useState(0);
  const initialRequest = useRef(null);

  const cancelMembership = useCallback(() => {
    const m = membership.current;
    m.generation += 1;
    m.abort?.abort();
    clearTimeout(m.timer);
  }, []);
  useEffect(() => {
    const m = membership.current;
    m.alive = true;
    return () => { m.alive = false; cancelMembership(); };
  }, [cancelMembership]);
  const unavailable = useCallback(() => {
    initialRequest.current?.abort();
    listeningSession.forget(epoch, trackId);
    cancelMembership();
    // Existing load([]) cancels pending downloads and stops playback; mixer logic is unchanged.
    engine.load([]);
    setView({ status: "error", track: null, error: "This track doesn’t exist, or it is private.", notFound: true });
  }, [engine, cancelMembership, epoch, trackId]);
  const refreshMembership = useCallback(() => {
    const m = membership.current;
    if (!m.alive || m.busy || !getToken()) return;
    cancelMembership();
    const generation = m.generation;
    m.timer = setTimeout(() => {
      const token = getToken();
      if (!token) return;
      const ctrl = new AbortController();
      m.abort = ctrl;
      fetchTrack(trackId, ctrl.signal).then(({ data }) => {
        if (!m.alive || ctrl.signal.aborted || m.generation !== generation || getToken() !== token) return;
        // No reload of stems and no REST-count overwrite of a newer realtime counter.
        setView((v) => v.status === "success" ? { ...v, track: { ...v.track, likedByMe: Boolean(data.likedByMe) } } : v);
        setMembershipRevision((n) => n + 1);
      }).catch((error) => {
        if (!m.alive || ctrl.signal.aborted || m.generation !== generation || getToken() !== token || error.name === "AbortError") return;
        if (error.status === 404) unavailable();
        // Network/5xx membership refresh failure leaves the existing REST/mixer view usable.
      });
    }, 50);
  }, [trackId, cancelMembership, unavailable]);
  const authExpired = useCallback(() => {
    if (view.track && !view.track.isPublic) unavailable();
    // REST, not a socket error, owns token rejection/session clearing.
    refreshMembership();
  }, [view.track, unavailable, refreshMembership]);
  const room = useTrackRoom(trackId, { enabled: view.status === "success",
    onSnapshot: refreshMembership, onLikes: refreshMembership, onUnavailable: unavailable, onAuthExpired: authExpired });
  const mutationStart = useCallback(() => { cancelMembership(); membership.current.busy = true; }, [cancelMembership]);
  const mutationSettled = () => {
    membership.current.busy = false;
    refreshMembership();
    room.resync();
  };

  useEffect(() => {
    const ctrl = new AbortController();
    initialRequest.current = ctrl;
    engine.stop();
    setView({ status: "loading", track: null, error: null });

    const load = async () => {
      const mix = savedMixId ? readSavedMix(await fetchSavedMix(savedMixId, ctrl.signal)) : null;
      if (mix && (mix.trackId !== trackId || !mix.source?.available)) {
        throw new ApiError(409, "This saved mix source changed or is no longer accessible.");
      }
      const json = await fetchTrack(trackId, ctrl.signal);
      return { json, mix };
    };
    load()
      .then(({ json, mix }) => {
        if (ctrl.signal.aborted) return; // page was left before the response was handled
        const track = withDemoStemLabels(json.data);
        setView({ status: "success", track, savedMix: mix, error: null });
        // stemId = channel key; keep the API order.
        const saved = !mix && resume && mixToken === null ? listeningSession.read(epoch, trackId) : null;
        engine.load(
          track.stems.map((s) => ({ id: s.stemId, name: s.name, url: s.audioUrl })),
          mix ? savedSnapshotToMix(mix.snapshot) : saved ? decodeSharedMix(saved.mixToken) : track.isPublic ? sharedMix : null,
        ).then(applied => {
          if (ctrl.signal.aborted || !applied || !saved || !engine.getSnapshot().mixRestored) return;
          engine.seek(Math.min(saved.position, engine.duration));
        });
      })
      .catch((err) => {
        if (err.name === "AbortError" || ctrl.signal.aborted) return;
        if (err.status === 404) listeningSession.forget(epoch, trackId);
        setView({
          status: "error",
          track: null,
          error: err.status === 404 ? "This track doesn’t exist, or it is private." : err.message,
          notFound: err.status === 404,
        });
      });

    return () => ctrl.abort();
  }, [trackId, nonce, engine, sharedMix, resume, mixToken, epoch, savedMixId]);

  useListeningCredit(trackId, engine, view.status === "success" && view.track.isPublic);
  const { status, track, error, notFound } = view;
  useEffect(() => {
    if (status !== 'success') return;
    const href = '#/tracks/'+trackId+(savedMixId ? '?savedMix='+savedMixId : mixToken ? '?mix='+encodeURIComponent(mixToken) : '');
    return activePlayer.attach(engine, track, epoch, href);
  }, [engine, track, epoch, status, trackId, savedMixId, mixToken]);
  const Author = track?.artist?._id ? "a" : "p";
  const catalog = useListeningCatalog(status === "success");
  const trackIndex = catalog.findIndex(item => item._id === trackId);
  const navigation = {
    previous: trackIndex > 0 ? catalog[trackIndex - 1]._id : null,
    next: trackIndex >= 0 ? catalog[trackIndex + 1]?._id : null,
  };

  return (
    <div className="track-detail-page">
      {status !== "success" && <BackLink />}

      {status === "loading" && (
        <div className="studio-skeleton flex items-center gap-4 rounded-2xl border border-line bg-paper p-4" aria-busy="true" aria-label="Loading track">
          <div className="aspect-square w-16 shrink-0 rounded-md bg-stone sm:w-24" />
          <div className="flex-1 space-y-3 pt-2">
            <div className="h-8 w-2/3 rounded bg-stone" />
            <div className="h-4 w-1/3 rounded bg-stone" />
            <div className="h-4 w-1/2 rounded bg-stone" />
          </div>
        </div>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-md border border-drums/40 bg-white p-6 text-center">
          <p className="font-bold text-drums">Couldn’t open this track</p>
          <p className="mt-1 text-sm text-graphite">{error}</p>
          <div className="mt-4 flex justify-center gap-3">
            {!notFound && (
              <button onClick={() => setNonce((n) => n + 1)} className="rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-black">
                Try again
              </button>
            )}
          </div>
        </div>
      )}

      <MixFeedback feedback={feedback} onDismiss={dismissFeedback} />
      {status === "success" && (
        <ListeningColumns stemCount={track.stems.length} mixer={<>
          <BackLink />
          <div className="listening-workbench">
            <header className="studio-detail-header listening-title studio-reveal flex flex-wrap items-start justify-between gap-3 sm:gap-4">
              <div className="flex min-w-0 gap-3 sm:flex-1 sm:items-center sm:gap-4">
                <PlaybackArtwork track={track} state={state} />
                <div className="min-w-0 space-y-2">
                  <h1 className="text-xl leading-tight font-semibold wrap-anywhere sm:text-3xl">{track.title}</h1>

                  <Author href={track.artist?._id ? "#/users/" + track.artist._id : undefined} className="flex min-w-0 items-center gap-2 text-sm text-graphite hover:underline">
                    {track.artist?.avatarUrl ? (
                      <img src={track.artist.avatarUrl} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-graphite text-[10px] font-bold text-paper">
                        {Array.from(publicName(track.artist, "?"))[0].toUpperCase()}
                      </span>
                    )}
                    <span className="truncate font-medium text-ink">{publicName(track.artist)}</span>
                  </Author>

                  <div className="flex flex-wrap gap-1.5">
                    <Chip>{track.genre}</Chip>
                    <Chip>{track.bpm} BPM</Chip>
                    <Chip>Key {track.key}</Chip>
                    <Chip>{track.stems.length} {track.stems.length === 1 ? "stem" : "stems"}</Chip>
                    {!track.isPublic && <Chip>Private</Chip>}
                  </div>
                </div>
              </div>
              <div className="listening-track-actions">
                <LikeButton trackId={track._id} initialLiked={track.likedByMe} initialCount={track.likesCount}
                  liveCount={room.status === "connected" ? room.likesCount : null}
                  membershipRevision={membershipRevision} onMutationStart={mutationStart} onMutationSettled={mutationSettled} />
                {active && <SaveMixButton onFeedback={setFeedback} track={track} engine={engine} savedMix={view.savedMix}
                  ready={state.status === "ready" && state.duration > 0 && state.stems.every(stem => !stem.error)}
                  onSaved={mix => setView(value => value.status === "success" ? { ...value, savedMix: mix } : value)} />}
                {track.isPublic && (
                  <ShareMixButton onFeedback={setFeedback} trackId={track._id} engine={engine} ready={state.status === "ready" && state.duration > 0} />
                )}
              </div>
            </header>
            {mixToken !== null && (!sharedMix || !track.isPublic) && (
              <p role="status" className="text-sm text-graphite">This mix link is unavailable. The track opened with its default settings.</p>
            )}
            {state.mixRestored && (
              <p role="status" className="text-sm text-graphite">{savedMixId ? "Saved mix loaded. Press Play to listen." : resume && mixToken === null ? "Previous mix restored. Press Play to continue." : "Shared mix loaded. Press Play to listen."}</p>
            )}
            <p className="mix-save-state" role="status">{getToken() && mixDirty ? "Changes not saved" : view.savedMix && !mixDirty ? "Saved to My mixes" : "\u00a0"}</p>
            <MixerPanel engine={engine} state={state} stemCount={track.stems.length} navigation={navigation} />
          </div>
        </>}>
          <section className="listening-about" aria-labelledby="listening-about-heading">
            <h2 id="listening-about-heading">About the track</h2>
            {track.description && <p className="max-w-prose whitespace-pre-line wrap-anywhere text-graphite">{track.description}</p>}
            {track.tags.length > 0 && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm wrap-anywhere">
                {track.tags.map((t) => (
                  <li key={t}>
                    <a href={`?tag=${encodeURIComponent(t)}#/catalog`} className="text-bass hover:underline">
                      #{t}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {track.isPublic && (
            <TrackComments trackId={track._id} engine={engine} canSeek={state.status === "ready" && state.duration > 0} />
          )}
          {active && <StemDownloads track={track} />}
          <RelatedTracks trackId={trackId} catalog={catalog} />
        </ListeningColumns>
      )}
    </div>
  );
}
