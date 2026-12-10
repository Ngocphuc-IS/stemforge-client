import { publicName } from "../lib/publicName";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { loginHref } from "../auth/next";
import { useAuth } from "../auth/useAuth";
import { useOwnerRequest } from "../hooks/useOwnerRequest";
import { createComment, deleteComment, fetchComments } from "../lib/commentApi";
import { formatTime } from "../lib/visual";
import UserAvatar from "./UserAvatar";

const MAX_LENGTH = 500;
const primaryButton = "rounded-sm bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-black disabled:opacity-50";
const secondaryButton = "rounded-sm border border-line bg-white px-3 py-2 text-sm font-medium text-ink hover:border-ink disabled:opacity-50";
const emptyThread = { comments: [], nextCursor: null, unavailable: false };

export default function TrackComments({ trackId, engine, canSeek }) {
  const { status, user } = useAuth();
  const viewerId = status === "authed" ? (user?._id ?? user?.id) : null;
  const fieldId = useId();
  const read = useOwnerRequest();
  const write = useOwnerRequest();
  const readPending = useRef(false);
  const writePending = useRef(false);
  const requestId = useRef(null);
  const [thread, setThread] = useState(emptyThread);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [body, setBody] = useState("");
  const [atSeconds, setAtSeconds] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (cursor) => {
    if (readPending.current) return;
    const { signal, stale } = read();
    readPending.current = true;
    try {
      const { data, nextCursor } = await fetchComments(trackId, cursor, signal);
      if (stale()) return;
      setThread((previous) => previous.unavailable ? previous : {
        comments: cursor ? [...previous.comments, ...data] : data,
        nextCursor,
        unavailable: false,
      });
    } catch (error) {
      if (stale()) return;
      if (error.status === 404) setThread({ ...emptyThread, unavailable: true });
      else setLoadError({ cursor, message: error.message });
    } finally {
      if (!stale()) {
        readPending.current = false;
        setLoading(false);
      }
    }
  }, [read, trackId]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) load(null); });
    return () => {
      active = false;
      readPending.current = false;
    };
  }, [load]);

  function reload(cursor) {
    setLoading(true);
    setLoadError(null);
    load(cursor);
  }

  function updateTimestamp(value) {
    setAtSeconds(value);
    requestId.current = null;
  }

  async function mutate(commentId, ev) {
    ev?.preventDefault();
    if (writePending.current || !viewerId || loading || (!commentId && !body.trim())) return;
    const { signal, stale } = write();
    writePending.current = true;
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      if (commentId) {
        await deleteComment(trackId, commentId, signal);
        if (stale()) return;
        setThread((previous) => ({
          ...previous,
          comments: previous.comments.filter((comment) => comment.id !== commentId),
        }));
        setConfirmDelete(null);
        setNotice("Comment deleted.");
      } else {
        requestId.current ??= crypto.randomUUID();
        const { data } = await createComment(trackId, { body, atSeconds, requestId: requestId.current }, signal);
        if (stale()) return;
        setThread((previous) => ({
          ...previous,
          comments: [data, ...previous.comments.filter((comment) => comment.id !== data.id)],
        }));
        setBody("");
        updateTimestamp(null);
        setNotice("Comment posted.");
      }
    } catch (error) {
      if (stale()) return;
      if (error.status === 404 && commentId) {
        setConfirmDelete(null);
        reload(null);
      } else if (error.status === 404) {
        setThread({ ...emptyThread, unavailable: true });
      } else {
        setActionError(error.message);
      }
    } finally {
      if (!stale()) {
        writePending.current = false;
        setSaving(false);
      }
    }
  }

  return (
    <section aria-labelledby={`${fieldId}-heading`} className="space-y-4 rounded-lg border border-line bg-paper p-4 sm:p-5">
      <h2 id={`${fieldId}-heading`} className="text-lg font-semibold">Comments</h2>
      {thread.unavailable ? <p className="text-sm text-graphite">Comments are unavailable for this track.</p> : (
        <>
          {viewerId ? (
            <form onSubmit={(ev) => mutate(null, ev)} className="space-y-2.5">
              <label htmlFor={fieldId} className="block text-sm font-medium text-ink">Leave a comment</label>
              <textarea
                id={fieldId} rows={2} maxLength={MAX_LENGTH} required disabled={saving}
                value={body}
                onChange={(ev) => { setBody(ev.target.value); requestId.current = null; }}
                className="block w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink"
              />
              <div className="flex flex-wrap items-center gap-2">
                {atSeconds === null ? (
                  <button type="button" className={secondaryButton} disabled={saving || !canSeek}
                    onClick={() => updateTimestamp(Math.floor(engine.currentTime))}>
                    Add current time
                  </button>
                ) : (
                  <button type="button" className={secondaryButton} disabled={saving}
                    onClick={() => updateTimestamp(null)} aria-label={`Remove timestamp ${formatTime(atSeconds)}`}>
                    {formatTime(atSeconds)} <span aria-hidden="true">×</span>
                  </button>
                )}
                <button type="submit" className={`${primaryButton} ml-auto`} disabled={saving || loading || !body.trim()}>
                  Post comment
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-graphite">
              <a href={loginHref()} className="font-medium text-ink underline">Log in</a> to comment.
            </p>
          )}

          {notice && <p role="status" className="text-sm text-graphite">{notice}</p>}
          {actionError && <p role="alert" className="text-sm text-drums">{actionError}</p>}
          {thread.comments.length > 0 && (
            <ul className="divide-y divide-line border-t border-line">
              {thread.comments.map((comment) => (
                <li key={comment.id} className="flex items-start gap-3 py-3">
                  <UserAvatar user={comment.author} className="h-10 w-10 text-base" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <a href={`#/users/${comment.author.id}`} className="min-w-0 font-semibold wrap-anywhere hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bass">{publicName(comment.author)}</a>
                      {comment.atSeconds !== null && (
                        <button type="button" disabled={!canSeek} onClick={() => engine.seek(comment.atSeconds)}
                          aria-label={`Seek to ${formatTime(comment.atSeconds)}`}
                          className="tnum rounded-sm bg-white px-2 py-1 font-semibold text-bass underline disabled:opacity-50">
                          {formatTime(comment.atSeconds)}
                        </button>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-sm wrap-anywhere">{comment.body}</p>
                    {viewerId === comment.author.id && (
                      confirmDelete === comment.id ? (
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span>Delete this comment?</span>
                          <button type="button" className={secondaryButton} disabled={saving || loading} onClick={() => mutate(comment.id)}>Delete</button>
                          <button type="button" className={secondaryButton} disabled={saving} onClick={() => setConfirmDelete(null)}>Cancel</button>
                        </div>
                      ) : (
                        <button type="button" className="text-xs text-graphite underline" disabled={saving}
                          onClick={() => { setActionError(""); setConfirmDelete(comment.id); }}>Delete comment</button>
                      )
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {loading && <p role="status" className="text-sm text-graphite">Loading comments…</p>}
          {loadError && (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-drums">Couldn’t load comments. {loadError.message}</p>
              <button type="button" className={secondaryButton} onClick={() => reload(loadError.cursor)}>Try again</button>
            </div>
          )}
          {!loading && !loadError && thread.comments.length === 0 && (
            <p className="text-sm text-graphite">No comments yet.</p>
          )}
          {!loading && !loadError && thread.nextCursor && (
            <button type="button" className={secondaryButton} disabled={saving} onClick={() => reload(thread.nextCursor)}>
              Load older comments
            </button>
          )}
        </>
      )}
    </section>
  );
}
