import { useEffect, useRef } from "react";
import { feedbackStore } from "../lib/feedbackStore";
// Existing callers retain their API; feedback is now hosted outside page layout.
export default function MixFeedback({ feedback, onDismiss }) {
  const last = useRef(null), dismiss = useRef(onDismiss);
  useEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);
  useEffect(() => {
    if (!feedback) { last.current = null; return; }
    if (last.current === feedback) return;
    last.current = feedback;
    feedbackStore.push(feedback);
    dismiss.current?.();
  }, [feedback]);
  return null;
}
