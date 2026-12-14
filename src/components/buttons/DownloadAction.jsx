// Lucian UX/UI Prompt #004 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#004
import "./button-effects.css";
export default function DownloadAction({ stem, phase, url, onPrepare, onCancel, onUsed, retry = true }) {
  const busy=phase === "preparing", ready=phase === "ready";
  const label=busy?"Preparing...":ready?"Download":phase === "used" || phase === "expired"?"Prepare again":phase === "error" && retry?"Try again":"Prepare download";
  const body=<><span className="u004-track" aria-hidden="true"/><span className="u004-label"><span className="u004-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ready?"m5 12 4 4L19 6":"M12 4v12m-5-5 5 5 5-5M5 20h14"}/></svg></span><span>{label}</span>{busy && <span className="u004-cancel" aria-hidden="true">&#215;</span>}</span></>;
  return <span className="u-buttons u004" data-phase={phase}>
    {ready?<a href={url} target="_blank" rel="noreferrer noopener" className="u004-btn" aria-label={`Download ${stem.name}`} onClick={onUsed} onAuxClick={onUsed}>{body}</a>:
      <button type="button" className="u004-btn" disabled={phase === "error" && !retry} onClick={busy?onCancel:onPrepare} aria-label={`${busy?"Cancel preparation":label}: ${stem.name}`}>{body}</button>}
  </span>;
}
