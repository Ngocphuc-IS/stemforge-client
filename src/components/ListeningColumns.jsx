import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import CoverArt from "./CoverArt";

export function ListeningColumns({ mixer, children }) {
  const channel = useRef(null);

  useLayoutEffect(() => {
    const column = channel.current;
    function fit() {
      // A short viewport or a long error message must stay reachable by normal page scroll.
      column.dataset.pinned = String(column.getBoundingClientRect().height <= window.innerHeight - 28);
    }
    const resize = new ResizeObserver(fit);
    resize.observe(column);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div className="listening-columns">
      <div className="listening-mixer" ref={channel}>{mixer}</div>
      <aside className="listening-notes" aria-label="Track information">{children}</aside>
    </div>
  );
}

export function RelatedTracks({ trackId }) {
  const [tracks, setTracks] = useState([]);
  useEffect(() => {
    const request = new AbortController();
    apiFetch("/api/tracks?limit=4", { auth: "none", signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted && Array.isArray(data)) {
          setTracks(data.filter(track => track.isPublic && track._id !== trackId).slice(0, 3));
        }
      })
      .catch(() => {
        // Suggestions are optional. A list error must leave the mixer and track metadata usable.
      });
    return () => request.abort();
  }, [trackId]);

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
                <span>{track.artist?.username ?? "Unknown author"}</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
