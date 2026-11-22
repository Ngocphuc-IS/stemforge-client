import { useEffect, useMemo, useSyncExternalStore } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../auth/useAuth";
import { getToken } from "../lib/api";
import { createRoomCallbacks, createTrackRoomClient, initialRoomState } from "../realtime/trackRoomClient";

const API = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const idle = { getSnapshot: () => initialRoomState, subscribe: () => () => {}, start() {}, stop() {}, resync() {}, retry() {} };

export function useTrackRoom(trackId, { enabled = true, onSnapshot, onLikes, onUnavailable, onAuthExpired } = {}) {
  const { status, epoch } = useAuth();
  const callbacks = useMemo(() => createRoomCallbacks(), []);
  useEffect(() => { callbacks.set({ onSnapshot, onLikes, onUnavailable, onAuthExpired }); },
    [callbacks, onSnapshot, onLikes, onUnavailable, onAuthExpired]);
  const token = status === "authed" ? getToken() : null;
  // Epoch fences an explicitly renewed session even if its token happens to be identical.
  const session = useMemo(() => ({ token, epoch }), [token, epoch]);
  const ready = enabled && (status === "guest" || (status === "authed" && typeof token === "string"));
  const client = useMemo(() => {
    if (!ready) return idle;
    return createTrackRoomClient({ trackId,
      createSocket: () => io(API || undefined, { autoConnect: false, forceNew: true,
        auth: session.token === null ? {} : { token: session.token }, reconnection: true,
        reconnectionDelay: 1000, reconnectionDelayMax: 10000, timeout: 15000 }),
      onSnapshot: callbacks.snapshot, onLikes: callbacks.likes,
      onUnavailable: callbacks.unavailable, onAuthExpired: callbacks.authExpired,
    });
  }, [trackId, ready, session, callbacks]);
  useEffect(() => { client.start(); return () => client.stop(); }, [client]);
  const state = useSyncExternalStore(client.subscribe, client.getSnapshot, client.getSnapshot);
  return { ...state, resync: client.resync, retry: client.retry };
}
