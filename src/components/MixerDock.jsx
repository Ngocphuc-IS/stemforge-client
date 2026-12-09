const finePointer = "(hover: hover) and (pointer: fine)";
const reducedMotion = "(prefers-reduced-motion: reduce)";

function resetDock(dock) {
  for (const button of dock.children) {
    button.style.removeProperty("--dock-scale");
    button.style.removeProperty("--dock-lift");
    delete button.dataset.dockNearest;
  }
}

function magnifyDock(dock, x, pointer = false) {
  if (!dock.closest(".studio-theme") || matchMedia(reducedMotion).matches) return;
  // Read all untransformed hit areas before changing the decorative faces.
  const buttons = Array.from(dock.children);
  const distances = buttons.map(button => {
    const rect = button.getBoundingClientRect();
    return Math.abs(x - rect.left - rect.width / 2);
  });
  const nearest = Math.min(...distances);
  buttons.forEach((button, index) => {
    const ratio = Math.min(1, distances[index] / 136);
    const influence = (1 + Math.cos(Math.PI * ratio)) / 2;
    button.style.setProperty("--dock-scale", (1 + .24 * influence).toFixed(3));
    button.style.setProperty("--dock-lift", (-9 * influence).toFixed(1) + "px");
    if (pointer && nearest === distances[index]) button.dataset.dockNearest = "";
    else delete button.dataset.dockNearest;
  });
}

export default function MixerDock({ controls }) {
  return (
    <div
      className="mixer-dock"
      role="group"
      aria-label="Playback controls"
      onPointerMove={event => {
        if (event.pointerType !== "touch" && matchMedia(finePointer).matches) {
          magnifyDock(event.currentTarget, event.clientX, true);
        }
      }}
      onPointerLeave={event => resetDock(event.currentTarget)}
      onFocus={event => {
        if (!event.target.matches("button:focus-visible")) return;
        const rect = event.target.getBoundingClientRect();
        magnifyDock(event.currentTarget, rect.left + rect.width / 2);
      }}
      onBlur={event => resetDock(event.currentTarget)}
    >
      {controls.map(({ key, icon, label, help, target, pressed, disabled, onClick }) => (
        <button key={key} type="button" data-control={key} className="mixer-dock-button"
          aria-label={help || label} title={help || label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
          <span className="mixer-dock-face">
            <span className="mixer-dock-icon" aria-hidden="true">{icon ?? label}</span>
            <span className="mixer-dock-label" aria-hidden="true">{target ?? label}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
