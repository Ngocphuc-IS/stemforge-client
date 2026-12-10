import { getExploreTracks, setExploreTracks } from "../lib/exploreTracksCache";
import { publicName } from "../lib/publicName";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import StudioHome from "../components/StudioHome";
import ContinueListening from "../components/ContinueListening";
import StudioSeasonalDecor from "../components/StudioSeasonalDecor";
import { useAppearance } from "../hooks/useChristmasSeason";
import { useTrackPreview } from "../hooks/useTrackPreview";
import { REEL_INTRO, reelProgress, selectedRecord, reelScrollOffset } from "../lib/exploreReel";

const limit = 6;

const reelReturn = { index: null };

function rememberReel(index) {
  reelReturn.index = index;
}

const getViewportStep = () => Math.max(310, window.innerHeight * 0.68);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function RecordLabel({ track }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <div className="reel-record" aria-hidden="true">
      <span className="record-label">
        {track.coverImageUrl && !imageFailed ? (
          <img src={track.coverImageUrl} alt="" draggable="false" onError={() => setImageFailed(true)} />
        ) : (
          <span className="record-fallback">{track.title.trim().slice(0, 1)}</span>
        )}
      </span>
      <i className="record-center" />
    </div>
  );
}

function RecordSlide({ track, index, active, onOpen }) {
  const title = track.title;
  return (
    <article className="reel-slide" aria-hidden={!active} data-current={active} data-record={track._id} style={{ "--record-tone": index % 6, "--offset": index + 1, "--distance": 1, "--tilt": "-24deg" }}>
      <RecordLabel track={track} />
      <div className="reel-track-copy">
        <h3 title={title}>{title}</h3>
        <p className="reel-track-meta">{track.artist?._id && <><a href={"#/users/" + track.artist._id} className="underline-offset-4 hover:underline" onClick={onOpen} tabIndex={active ? undefined : -1}>{publicName(track.artist)}</a>{" · "}</>}
          {[track.genre, track.bpm && track.bpm + " BPM", track.stems?.length && track.stems.length + " stems"].filter(Boolean).join(" · ")}</p>
        <a className="reel-main-link" href={"#/tracks/" + track._id} onClick={onOpen} tabIndex={active ? undefined : -1} aria-label={"Open mixer for " + title}>
          Open mixer <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
}

export default function StudioExplorePage({ explore }) {
  const seasonal = useAppearance() === "christmas";
  const zone = useRef(null);
  const stage = useRef(null);
  const position = useRef(REEL_INTRO);
  const restore = useRef(null);
  const enteringExplore = useRef(explore);
  const [tracks, setTracks] = useState(() => getExploreTracks() ?? []);
  const [status, setStatus] = useState(() => getExploreTracks() ? "ready" : "loading");
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState(REEL_INTRO);
  const [inView, setInView] = useState(false);
  const preview = useTrackPreview(tracks[active], inView);

  useEffect(() => {
    if (getExploreTracks()) return;
    const request = new AbortController();
    apiFetch("/api/tracks?limit=" + limit, { signal: request.signal, auth: "none" })
      .then(response => {
        if (request.signal.aborted) return;
        const records = Array.isArray(response.data) ? response.data : [];
        setExploreTracks(records);
        setTracks(records);
        setStatus("ready");
      })
      .catch(() => { if (!request.signal.aborted) setStatus("error"); });
    return () => request.abort();
  }, [attempt]);

  useLayoutEffect(() => {
    if (!tracks.length) return;
    const reel = zone.current;
    const frame = stage.current;
    const slides = [...frame.querySelectorAll(".reel-slide")];
    let raf = 0;
    let lastSelected = -1;
    let lastVisible = false;
    let step = getViewportStep();

    function update() {
      raf = 0;
      const frameRect = frame.getBoundingClientRect();
      const visible = document.visibilityState === "visible" &&
        frameRect.top <= window.innerHeight * .35 && frameRect.bottom >= window.innerHeight * .65;
      frame.dataset.inView = String(visible);
      if (visible !== lastVisible) {
        lastVisible = visible;
        setInView(visible);
      }
      const routeOffset = -reel.getBoundingClientRect().top;
      const progress = reelProgress(routeOffset, step, tracks.length);
      const selected = selectedRecord(progress);
      const slideProgress = reduceMotion() ? selected : progress;
      position.current = progress;
      frame.style.setProperty("--reel-position", slideProgress);

      for (const [index, slide] of slides.entries()) {
        const relative = index - slideProgress;
        slide.style.setProperty("--offset", relative);
        slide.style.setProperty("--distance", Math.min(1, Math.abs(relative)));
        slide.style.setProperty("--tilt", clamp(relative, -1, 1) * -24 + "deg");
      }
      if (selected !== lastSelected) {
        lastSelected = selected;
        setActive(selected);
      }
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(update);
    }

    function visibility() {
      if (document.visibilityState !== "visible") {
        frame.dataset.inView = "false";
        lastVisible = false;
        setInView(false);
      } else schedule();
    }

    function resize() {
      step = getViewportStep();
      reel.style.setProperty("--reel-travel", tracks.length * step + "px");
      schedule();
    }

    resize();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [tracks]);

  useLayoutEffect(() => {
    if (!explore) {
      restore.current = null;
      enteringExplore.current = false;
      stage.current.classList.remove("reel-returning");
      return;
    }
    const returning = reelReturn.index;
    // Show the Explore loading panel immediately; restore its record once data is ready.
    const pendingReturn = status === "loading";
    const target = tracks.length ? clamp(returning ?? restore.current ?? REEL_INTRO, REEL_INTRO, tracks.length - 1) : REEL_INTRO;
    if (!pendingReturn) {
      rememberReel(null);
      restore.current = target;
    }
    const destination = zone.current;
    const top = window.scrollY + destination.getBoundingClientRect().top + reelScrollOffset(target, getViewportStep());
    const instant = enteringExplore.current || returning !== null || reduceMotion();
    window.scrollTo({ top: Math.round(top), behavior: instant ? "instant" : "smooth" });
    if (returning !== null && !pendingReturn) {
      stage.current.classList.add("reel-returning");
      stage.current.querySelectorAll(".reel-slide")[target]?.querySelector(".reel-main-link")?.focus({ preventScroll: true });
    }
  }, [explore, tracks, status]);

  function showSlide(index, behavior = "smooth") {
    const top = window.scrollY + zone.current.getBoundingClientRect().top + reelScrollOffset(index, getViewportStep());
    window.scrollTo({ top: Math.round(top), behavior: reduceMotion() ? "instant" : behavior });
  }

  function onKeyDown(event) {
    const delta = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!delta) return;
    event.preventDefault();
    const selected = clamp(selectedRecord(position.current) + delta, REEL_INTRO, tracks.length - 1);
    showSlide(selected, "instant");
    requestAnimationFrame(() => {
      const focusTarget = selected === REEL_INTRO ? stage.current : stage.current.querySelectorAll(".reel-slide")[selected]?.querySelector(".reel-main-link");
      focusTarget?.focus({ preventScroll: true });
    });
  }

  function rememberTrack(event, index) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    rememberReel(index);
    if (location.hash !== "#/explore") history.replaceState(history.state, "", "#/explore");
  }

  return (
    <div className="records-preview">
      <StudioHome />
      <section className="record-reel" aria-labelledby="record-reel-heading" ref={zone}>
        <div className="record-reel-frame" ref={stage} onKeyDown={onKeyDown} data-preview-status={preview.status}
          role="group" aria-roledescription="carousel" aria-label="Explore Tracks. Use Left and Right arrow keys to browse." tabIndex={0}>
          {seasonal && <StudioSeasonalDecor place="explore" />}
          <header className="reel-heading">
            <h2 id="record-reel-heading">Explore</h2>
            <div className="reel-heading-actions">
              <ContinueListening compact />
              <a href="#/catalog">All tracks <span aria-hidden="true">↗</span></a>
            </div>
          </header>
          {status === "loading" && <p className="reel-status" role="status">Loading tracks…</p>}
          {status === "error" && <div className="reel-status" role="alert">
            <p>Could not load public tracks.</p>
            <button className="reel-main-link" type="button" onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>Try again</button>
          </div>}
          {status === "ready" && !tracks.length && <p className="reel-status">No public tracks yet.</p>}
          <div className="reel-ruler" aria-hidden="true" />
          <div className="reel-slides">
            {tracks.map((track, index) => <RecordSlide key={track._id} track={track} index={index} active={index === active} onOpen={event => rememberTrack(event, index)} />)}
          </div>
        </div>
      </section>
    </div>
  );
}
