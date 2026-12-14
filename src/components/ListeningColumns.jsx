import { publicName } from "../lib/publicName";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import CoverArt from "./CoverArt";

export function ListeningColumns({ mixer, children, stemCount }) {
  const channel = useRef(null);

  useLayoutEffect(() => {
    const column = channel.current;
    function fit() {
      const height = window.innerHeight;
      column.parentElement.dataset.density = height <= 690 ? "short" : stemCount >= 4 || height <= 840 ? "compact" : "normal";
      // If the controls cannot fit even at compact density, keep them reachable by page scroll.
      const pinTop = Number.parseFloat(getComputedStyle(column).getPropertyValue("--listening-pin-top"));
      column.dataset.pinned = String(column.getBoundingClientRect().height + pinTop <= height - 1);
    }
    const resize = new ResizeObserver(fit);
    resize.observe(column);
    window.addEventListener("resize", fit);
    fit();
    // A new Track opens at the workbench, rather than underneath the page masthead.
    // Do this once per mount; later loading/resize updates must not fight user scrolling.
    column.scrollIntoView({ block: "start", behavior: "instant" });
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [stemCount]);

  return (
    <div className="listening-columns" data-stem-count={stemCount}>
      <div className="listening-mixer" ref={channel}>{mixer}</div>
      <aside className="listening-notes" aria-label="Track information">{children}</aside>
    </div>
  );
}

export function useListeningCatalog(enabled) {
  const [tracks, setTracks] = useState([]);
  useEffect(() => {
    if (!enabled) return;
    const request = new AbortController();
    apiFetch("/api/tracks?limit=24", { auth: "none", signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted && Array.isArray(data)) {
          setTracks(data.filter(track => track.isPublic));
        }
      })
      .catch(() => {
        // Suggestions are optional. A list error must leave the mixer and track metadata usable.
      });
    return () => request.abort();
  }, [enabled]);
  return tracks;
}

export function RelatedTracks({ trackId, catalog }) {
  const tracks = catalog.filter(track => track._id !== trackId).slice(0, 3);
  if (!tracks.length) return null;
  return (
    <section className="related-listening" aria-labelledby="related-listening-heading">
      <h2 id="related-listening-heading">Listen next</h2>
      <ul>
        {tracks.map(track => (
          <li key={track._id}>
            <a href={"#/tracks/" + track._id}>
              <CoverArt track={track} className="related-cover" />
              <div>
                <strong>{track.title}</strong>
                <span>{publicName(track.artist)}</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
