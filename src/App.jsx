import { useEffect, useState } from "react";
import TrackListPage from "./pages/TrackListPage";
import TrackDetailPage from "./pages/TrackDetailPage";
import MixerTestPage from "./pages/MixerTestPage";

// Minimal hash router (no extra dependency yet):
//   #/                   track list
//   #/tracks/<trackId>   track detail + mixer
//   #/mixer              mixer test page
function parseRoute(hash) {
  if (hash === "#/mixer") return { name: "mixer" };
  const m = /^#\/tracks\/([0-9a-fA-F]{24})$/.exec(hash);
  if (m) return { name: "detail", trackId: m[1].toLowerCase() };
  return { name: "list" };
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const route = parseRoute(hash);
  return (
    <div className="min-h-screen bg-slate-50">
      {route.name === "mixer" && <MixerTestPage />}
      {route.name === "detail" && <TrackDetailPage key={route.trackId} trackId={route.trackId} />}
      {route.name === "list" && (
        <TrackListPage onSelectTrack={(id) => { window.location.hash = `#/tracks/${id}`; }} />
      )}
    </div>
  );
}
