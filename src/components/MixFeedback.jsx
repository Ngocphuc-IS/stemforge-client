import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

// Keep feedback outside the mixer layout and its animated/sticky ancestors.
export default function MixFeedback({ feedback, onDismiss }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!feedback || feedback.copyLink) return;
    const timer = setTimeout(() => {
      if (!ref.current?.contains(document.activeElement)) onDismiss();
    }, 6000);
    return () => clearTimeout(timer);
  }, [feedback, onDismiss]);
  if (!feedback) return null;
  return createPortal(
    <aside ref={ref} className="mix-feedback" role="status" aria-live="polite" aria-atomic="true">
      <div className="mix-feedback-body">
        <p>{feedback.message}{feedback.href && <> <a href={feedback.href}>My mixes</a></>}</p>
        {feedback.copyLink && <input aria-label="Mix link" value={feedback.copyLink} readOnly
          onFocus={event => event.currentTarget.select()} />}
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </aside>,
    document.querySelector(".stemforge-app") ?? document.body,
  );
}
