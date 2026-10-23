import { useEffect, useState } from "react";
import TrackListPage from "./pages/TrackListPage";
import MixerTestPage from "./pages/MixerTestPage";

export default function App() {
  // Temporary routing: open http://localhost:5173/#/mixer for the mixer test page.
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {hash === "#/mixer" ? (
        <MixerTestPage />
      ) : (
        <TrackListPage onSelectTrack={(id) => console.log("open track", id)} />
      )}
    </div>
  );
}
