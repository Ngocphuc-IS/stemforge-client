function bytes(value) {
  return value >= 1048576 ? (value / 1048576).toFixed(1) + " MB" : Math.round(value / 1024) + " KB";
}
export default function StemLoadProgress({ state, engine, showHeading = true, showBars = true }) {
  const rows = state.loadingStems ?? [];
  return <div className="stem-load-progress" aria-label="Stem loading progress">
    {showHeading && <p className="text-sm font-semibold">{state.retrying?.length ? "Retrying audio - playback stays paused" : state.status === "loading" ? "Preparing your stems" : "Audio needs attention"}</p>}
    <ul>{rows.map(row => {
      const percent = row.totalBytes && row.phase === "loading" ? Math.min(99, Math.floor(row.loadedBytes / row.totalBytes * 100)) : null;
      const label = row.phase === "ready" ? "Loaded" : row.phase === "decoding" ? "Decoding audio" : row.phase === "error" ? "Could not load" :
        percent !== null ? percent + "%" : row.loadedBytes ? bytes(row.loadedBytes) + " received" : "Downloading";
      return <li key={row.id}><span className="truncate font-medium">{row.name}</span><span className="text-xs text-graphite">{label}</span>
        {showBars && row.phase === "loading" && <progress max="100" {...(percent === null ? {} : { value: percent })} aria-label={"Loading " + row.name} />}
        {row.phase === "error" && state.status === "ready" && state.duration === 0 && <button className="profile-button" onClick={() => engine.retryStem(row.id)}>Retry {row.name}</button>}
      </li>;
    })}</ul>
  </div>;
}
