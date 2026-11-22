// Consumes the existing backend Draft protocol. Epoch/seq are not durable delivery.
const integer = (n) => Number.isSafeInteger(n) && n >= 0;
const validEpoch = (value) => typeof value === "string" && value.length > 0 && value.length <= 128;
export const initialRoomState = Object.freeze({
  status: "idle", listenersCount: null, likesCount: null, epoch: null,
  listenersSeq: -1, likesSeq: -1, errorCode: null,
});

// Event subscriptions stay fixed; React supplies committed callbacks from an effect.
export function createRoomCallbacks() {
  let current = {};
  return {
    set(value) { current = value; },
    snapshot() { current.onSnapshot?.(); }, likes() { current.onLikes?.(); },
    unavailable() { current.onUnavailable?.(); }, authExpired() { current.onAuthExpired?.(); },
  };
}

export function createTrackRoomClient({ trackId, createSocket, onSnapshot, onLikes, onUnavailable, onAuthExpired,
  ackTimeout = 10000, retryDelay = 1000, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const id = String(trackId).toLowerCase();
  let state = initialRoomState, socket = null, active = false, terminal = false;
  let generation = 0, pending = null, timer = null, failures = 0;
  const subscribers = new Set();
  const notify = (callback) => { try { callback?.(); } catch { /* REST/UI work cannot break the socket. */ } };
  function update(patch) { state = Object.freeze({ ...state, ...patch }); subscribers.forEach((fn) => fn()); }
  function clearRetry() { if (timer !== null) clearTimer(timer); timer = null; }
  function invalidate() { generation += 1; pending = null; clearRetry(); }
  function end(status, code, callback) {
    if (!active || terminal) return;
    terminal = true;
    invalidate();
    update({ ...initialRoomState, status, errorCode: code });
    disposeSocket(false);
    notify(callback);
  }
  function scheduleSnapshot() {
    if (!active || terminal || !socket?.connected || timer !== null) return;
    timer = setTimer(() => { timer = null; requestSnapshot(); }, retryDelay);
  }
  function recover(code) {
    invalidate();
    failures += 1;
    update({ status: "error", errorCode: code });
    if (failures < 3) scheduleSnapshot();
  }
  function applyEvent(topic, event) {
    if (event.epoch !== state.epoch) { scheduleSnapshot(); return; }
    const seqKey = topic === "listeners" ? "listenersSeq" : "likesSeq";
    const countKey = topic === "listeners" ? "listenersCount" : "likesCount";
    if (event.seq <= state[seqKey]) return;
    if (event.seq !== state[seqKey] + 1) { scheduleSnapshot(); return; }
    update({ [seqKey]: event.seq, [countKey]: topic === "listeners" ? event.count : event.likesCount });
    if (topic === "likes") notify(onLikes);
  }
  function receive(topic, event) {
    if (!active || terminal || !socket?.connected || event?.trackId !== id ||
        !validEpoch(event.epoch) || !integer(event.seq) ||
        !integer(topic === "listeners" ? event.count : event.likesCount)) return;
    if (pending) {
      if (pending.events.length === 128) { pending.events.shift(); pending.resync = true; }
      pending.events.push({ topic, event });
    } else applyEvent(topic, event);
  }
  function requestSnapshot() {
    if (!active || terminal || !socket?.connected) return;
    if (pending) { pending.resync = true; return; }
    clearRetry();
    const join = { generation: ++generation, events: [], resync: false };
    pending = join;
    update({ status: "joining", errorCode: null });
    try { socket.timeout(ackTimeout).emit("track:join", { trackId: id }, (error, reply) => {
      if (!active || terminal || !socket?.connected || generation !== join.generation || pending !== join) return;
      pending = null;
      if (error) { recover("ACK_TIMEOUT"); return; }
      if (!reply?.ok) {
        const code = reply?.error?.code;
        if (code === "NOT_FOUND") return end("unavailable", code, onUnavailable);
        if (code === "UNAUTHENTICATED") return end("auth-expired", code, onAuthExpired);
        recover(code === "RATE_LIMITED" ? code : "INTERNAL_ERROR");
        return;
      }
      const data = reply.data;
      if (data?.trackId !== id || !validEpoch(data.epoch) ||
          ![data.listenersCount, data.likesCount, data.listenersSeq, data.likesSeq].every(integer)) {
        recover("INVALID_SNAPSHOT");
        return;
      }
      const sameEpoch = state.epoch === data.epoch;
      const listeners = !sameEpoch || data.listenersSeq >= state.listenersSeq;
      const likes = !sameEpoch || data.likesSeq >= state.likesSeq;
      failures = 0;
      update({ status: "connected", epoch: data.epoch, errorCode: null,
        ...(listeners ? { listenersCount: data.listenersCount, listenersSeq: data.listenersSeq } : {}),
        ...(likes ? { likesCount: data.likesCount, likesSeq: data.likesSeq } : {}),
      });
      // Buffer before ACK; each topic has an independent sequence. Other epochs are discarded.
      join.events.filter(({ event }) => event.epoch === data.epoch)
        .sort((a, b) => a.event.seq - b.event.seq)
        .forEach(({ topic, event }) => applyEvent(topic, event));
      notify(onSnapshot);
      if (join.resync) scheduleSnapshot();
    }); } catch { recover("CONNECTION_ERROR"); }
  }
  const handlers = {
    connect() {
      if (!active || terminal) return;
      invalidate(); failures = 0;
      update({ ...initialRoomState, status: "joining" });
      requestSnapshot();
    },
    disconnect() {
      if (!active || terminal) return;
      invalidate();
      update({ ...initialRoomState, status: "offline" });
    },
    connect_error(error) {
      if (!active || terminal) return;
      if (error?.data?.code === "UNAUTHENTICATED") return end("auth-expired", "UNAUTHENTICATED", onAuthExpired);
      invalidate();
      update({ ...initialRoomState, status: "error", errorCode: "CONNECTION_ERROR" });
    },
    "listeners:count": (event) => receive("listeners", event),
    "like:updated": (event) => receive("likes", event),
    "track:unavailable"(event) {
      if (event?.trackId === id && event.code === "NOT_FOUND") end("unavailable", event.code, onUnavailable);
    },
    "auth:expired"(event) {
      if (event?.code === "UNAUTHENTICATED") end("auth-expired", event.code, onAuthExpired);
    },
  };
  function disposeSocket(sendLeave) {
    const current = socket;
    socket = null;
    if (!current) return;
    Object.entries(handlers).forEach(([name, handler]) => {
      try { current.off(name, handler); } catch { /* Continue cleanup if transport teardown already began. */ }
    });
    try {
      // ACK is required by the existing protocol; disconnect is the final membership cleanup.
      if (sendLeave && current.connected) current.emit("track:leave", { trackId: id }, () => {});
    } catch { /* Leave is best effort when the transport is closing. */ }
    finally { try { current.disconnect(); } catch { /* A transport failure must not break React cleanup. */ } }
  }
  function connectSocket() {
    update({ ...initialRoomState, status: "connecting" });
    try {
      if (!socket) {
        socket = createSocket();
        Object.entries(handlers).forEach(([name, handler]) => socket.on(name, handler));
      }
      socket.connect();
    } catch {
      invalidate();
      disposeSocket(false);
      update({ ...initialRoomState, status: "error", errorCode: "CONNECTION_ERROR" });
    }
  }
  return {
    getSnapshot: () => state,
    subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
    start() {
      if (active) return;
      active = true; terminal = false; failures = 0;
      if (!/^[a-f\d]{24}$/.test(id)) { end("unavailable", "INVALID_PAYLOAD", onUnavailable); return; }
      connectSocket();
    },
    resync: requestSnapshot,
    retry() {
      if (!active || terminal) return;
      failures = 0;
      if (socket?.connected) requestSnapshot();
      else connectSocket();
    },
    stop() {
      if (!active) return;
      active = false; invalidate();
      disposeSocket(true);
    },
  };
}
