import { useRef, useState } from "react";
import Modal from "./Modal";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { deleteTrack, isDone } from "../lib/manageApi";

const ghost = "rounded-sm border border-ink px-5 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-line disabled:text-graphite/60 disabled:hover:bg-transparent";
const danger = "rounded-sm bg-drums px-5 py-2 text-sm font-medium text-white hover:brightness-90 disabled:cursor-not-allowed disabled:opacity-50";

// Asks before deleting one of my tracks. DELETE answers 204 with no body. It removes the Track record only.
// A 404 means it is already gone, which is what the person wanted, so it counts as done.
export default function DeleteTrackDialog({ track, onClose, onDeleted }) {
  const begin = useOwnerRequest();
  const busyRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (busyRef.current) return; // a second click while the request runs does nothing
    busyRef.current = true;
    setDeleting(true);
    setError("");
    const { signal, stale } = begin();
    try {
      await deleteTrack(track._id, signal);
      if (stale()) return;
      onDeleted({ alreadyGone: false });
    } catch (err) {
      if (err.name === "AbortError" || stale()) return;
      if (isDone(err)) onDeleted({ alreadyGone: false });
      else if (err.status === 404) onDeleted({ alreadyGone: true });
      else if (err.status === 403) setError("You can only delete your own tracks.");
      else setError(err.message);
    } finally {
      busyRef.current = false;
      if (!stale()) setDeleting(false);
    }
  }

  return (
    <Modal title="Delete this track?" onClose={onClose} busy={deleting}>
      <p className="text-sm">
        <span className="font-bold break-words">“{track.title}”</span> will be deleted for good. This can’t be undone.
      </p>
      {error && (
        <p role="alert" className="mt-4 rounded-md border border-drums/40 bg-white p-3 text-sm text-drums">
          Couldn’t delete the track. {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className={ghost} onClick={onClose} disabled={deleting} autoFocus>
          Cancel
        </button>
        <button type="button" className={danger} onClick={confirm} disabled={deleting}>
          {deleting ? "Deleting…" : error ? "Try again" : "Delete track"}
        </button>
      </div>
    </Modal>
  );
}
