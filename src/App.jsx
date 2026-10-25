import TrackListPage from "./pages/TrackListPage";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <TrackListPage onSelectTrack={(id) => console.log("open track", id)} />
    </div>
  );
}
