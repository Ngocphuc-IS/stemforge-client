import test from "node:test";
import assert from "node:assert/strict";
import { createTrackRoomClient } from "../src/realtime/trackRoomClient.js";

const ID = "507f1f77bcf86cd799439011";
const OTHER = "507f1f77bcf86cd799439012";
class Socket {
  connected = false;
  handlers = new Map();
  joins = [];
  leaves = [];
  on(name, fn) { this.handlers.set(name, fn); return this; }
  off(name, fn) { if (this.handlers.get(name) === fn) this.handlers.delete(name); return this; }
  deliver(name, payload) { this.handlers.get(name)?.(payload); }
  connect() { this.connected = true; this.deliver("connect"); }
  disconnect() { this.connected = false; this.deliver("disconnect"); }
  timeout() { return this; }
  emit(name, payload, ack) { (name === "track:join" ? this.joins : this.leaves).push({ payload, ack }); }
  ack(index = this.joins.length - 1, data = {}, error = null) {
    this.joins[index].ack(error, { ok: true, data: { trackId: ID, epoch: "epoch-a", listenersCount: 1, likesCount: 0,
      listenersSeq: 1, likesSeq: 0, ...data } });
  }
}
function setup(callbacks = {}) {
  const socket = new Socket();
  let nextTimer = 0;
  const timers = new Map();
  const client = createTrackRoomClient({ trackId: ID, createSocket: () => socket, ...callbacks,
    setTimer: (fn) => { timers.set(++nextTimer, fn); return nextTimer; }, clearTimer: (id) => timers.delete(id),
  });
  client.start();
  return { socket, client, timers, flush() { const fns = [...timers.values()]; timers.clear(); fns.forEach((fn) => fn()); } };
}
const like = (seq, likesCount, epoch = "epoch-a") => ({ trackId: ID, epoch, seq, likesCount });
const presence = (seq, count, epoch = "epoch-a") => ({ trackId: ID, epoch, seq, count });

test("join uses exactly trackId and snapshot is the authority", () => {
  const { socket, client } = setup();
  assert.deepEqual(socket.joins[0].payload, { trackId: ID }); socket.ack();
  assert.equal(client.getSnapshot().status, "connected"); assert.equal(client.getSnapshot().listenersCount, 1);
  assert.equal("likedByMe" in client.getSnapshot(), false); client.stop();
});
test("events before ACK are buffered and applied independently above its baselines", () => {
  const { socket, client } = setup();
  socket.deliver("like:updated", like(2, 8)); socket.deliver("like:updated", like(1, 7));
  socket.deliver("listeners:count", presence(2, 3)); socket.ack();
  assert.equal(client.getSnapshot().likesCount, 8); assert.equal(client.getSnapshot().listenersCount, 3); client.stop();
});
test("duplicate/old sequence and wrong Track events cannot regress state", () => {
  const { socket, client, timers } = setup(); socket.ack(); socket.deliver("like:updated", like(1, 4));
  socket.deliver("like:updated", like(1, 99)); socket.deliver("like:updated", { ...like(2, 99), trackId: OTHER });
  socket.deliver("listeners:count", presence(0, 99));
  assert.equal(client.getSnapshot().likesCount, 4); assert.equal(client.getSnapshot().listenersCount, 1); assert.equal(timers.size, 0); client.stop();
});
test("unexpected epoch schedules one resync but is not adopted as a snapshot", () => {
  const { socket, client, timers, flush } = setup(); socket.ack();
  socket.deliver("like:updated", like(1, 99, "new-epoch")); socket.deliver("listeners:count", presence(8, 99, "new-epoch"));
  assert.equal(client.getSnapshot().epoch, "epoch-a"); assert.equal(timers.size, 1); flush(); socket.ack(1, { epoch: "new-epoch", likesCount: 5 });
  assert.equal(client.getSnapshot().likesCount, 5); client.stop();
});
test("sequence gap requests a fresh snapshot instead of applying an unverified count", () => {
  const { socket, client, flush } = setup(); socket.ack(); socket.deliver("like:updated", like(3, 99));
  assert.equal(client.getSnapshot().likesCount, 0); flush(); socket.ack(1, { likesSeq: 3, likesCount: 10 });
  assert.equal(client.getSnapshot().likesCount, 10); client.stop();
});
test("an older same-epoch resync snapshot never regresses either topic", () => {
  const { socket, client } = setup(); socket.ack(); socket.deliver("like:updated", like(1, 7)); socket.deliver("listeners:count", presence(2, 4));
  client.resync(); socket.ack(1); assert.equal(client.getSnapshot().likesCount, 7); assert.equal(client.getSnapshot().listenersCount, 4); client.stop();
});
test("disconnect clears counts and invalidates old ACKs; every connect rejoins", () => {
  const { socket, client } = setup(); socket.disconnect(); socket.connect(); socket.ack(0, { likesCount: 99 });
  assert.equal(client.getSnapshot().likesCount, null); socket.ack(1, { epoch: "epoch-b", likesCount: 5 });
  assert.equal(client.getSnapshot().epoch, "epoch-b"); assert.equal(client.getSnapshot().likesCount, 5); client.stop();
});
test("old buffered epochs are discarded when reconnect snapshot establishes a new epoch", () => {
  const { socket, client } = setup(); socket.deliver("like:updated", like(1, 99)); socket.ack(0, { epoch: "epoch-b", likesCount: 3 });
  assert.equal(client.getSnapshot().likesCount, 3); client.stop();
});
test("unavailable invalidates pending ACK/events and notifies exactly once", () => {
  let unavailable = 0; const { socket, client } = setup({ onUnavailable: () => unavailable++ });
  socket.deliver("track:unavailable", { trackId: ID, code: "NOT_FOUND" }); socket.ack(0, { likesCount: 99 });
  socket.deliver("track:unavailable", { trackId: ID, code: "NOT_FOUND" });
  assert.equal(client.getSnapshot().status, "unavailable"); assert.equal(unavailable, 1); client.stop();
});
test("NOT_FOUND and UNAUTHENTICATED join ACKs are terminal", () => {
  for (const code of ["NOT_FOUND", "UNAUTHENTICATED"]) {
    const { socket, client, timers } = setup(); socket.joins[0].ack(null, { ok: false, error: { code } });
    assert.equal(client.getSnapshot().status, code === "NOT_FOUND" ? "unavailable" : "auth-expired"); assert.equal(timers.size, 0); assert.equal(socket.connected, false); client.stop();
  }
});
test("expired/connect_error auth cannot fall back to guest or reconnect silently", () => {
  for (const event of ["auth:expired", "connect_error"]) {
    let n = 0; const { socket, client } = setup({ onAuthExpired: () => n++ });
    socket.deliver(event, event === "auth:expired" ? { code: "UNAUTHENTICATED" } : { data: { code: "UNAUTHENTICATED" } });
    client.retry(); socket.ack(0); assert.equal(client.getSnapshot().status, "auth-expired"); assert.equal(n, 1); client.stop();
  }
});
test("stop leaves with ACK, unregisters handlers, clears timers, rejects late callbacks", () => {
  const { socket, client, timers } = setup(); socket.ack(); socket.deliver("like:updated", like(4, 99)); client.stop();
  assert.equal(socket.leaves.length, 1); assert.equal(typeof socket.leaves[0].ack, "function"); assert.equal(socket.handlers.size, 0); assert.equal(timers.size, 0);
  const previous = client.getSnapshot(); socket.ack(0, { likesCount: 123 }); assert.equal(client.getSnapshot(), previous);
});
test("a different Track/session controller is unaffected by the old session ACK", () => {
  const old = setup(); old.client.stop(); const current = setup({ trackId: OTHER }); current.socket.ack(0, { trackId: OTHER });
  old.socket.ack(0, { likesCount: 99 }); assert.equal(current.client.getSnapshot().likesCount, 0); current.client.stop();
});
test("ACK timeout does not assume no membership; bounded retry joins for a snapshot", () => {
  const { socket, client, flush } = setup(); socket.joins[0].ack(new Error("timeout"));
  assert.equal(client.getSnapshot().errorCode, "ACK_TIMEOUT"); flush(); socket.ack(1, { likesCount: 5 });
  assert.equal(client.getSnapshot().likesCount, 5); socket.ack(0, { likesCount: 99 }); assert.equal(client.getSnapshot().likesCount, 5); client.stop();
});
test("rate-limited joins use delayed bounded retries, not a tight loop", () => {
  const { socket, client, timers, flush } = setup();
  for (let n = 0; n < 3; n++) { socket.joins[n].ack(null, { ok: false, error: { code: "RATE_LIMITED" } }); if (n < 2) { assert.equal(timers.size, 1); flush(); } }
  assert.equal(socket.joins.length, 3); assert.equal(timers.size, 0); assert.equal(client.getSnapshot().status, "error"); client.stop();
});
test("malformed messages are ignored; malformed ACK is recoverable", () => {
  const { socket, client, timers } = setup(); socket.deliver("like:updated", { ...like(1, 9), seq: -1 });
  socket.ack(0, { likesCount: "9" }); assert.equal(client.getSnapshot().errorCode, "INVALID_SNAPSHOT"); assert.equal(timers.size, 1); client.stop();
});
test("subscriber/callback notifications preserve the counter contract without a personal heart", () => {
  let snapshots = 0, likes = 0; const { socket, client } = setup({ onSnapshot: () => snapshots++, onLikes: () => likes++ });
  socket.ack(); socket.deliver("like:updated", { ...like(1, 4), likedByMe: true });
  assert.equal(snapshots, 1); assert.equal(likes, 1); assert.equal("likedByMe" in client.getSnapshot(), false); client.stop();
});
test("REST callback failures and socket creation failures stay inside realtime", () => {
  const { socket, client } = setup({ onSnapshot: () => { throw new Error("REST unavailable"); } }); socket.ack(); assert.equal(client.getSnapshot().status, "connected"); client.stop();
  const broken = createTrackRoomClient({ trackId: ID, createSocket: () => { throw new Error("offline"); } });
  assert.doesNotThrow(() => broken.start()); assert.equal(broken.getSnapshot().status, "error"); broken.stop();
});
test("repeated start/stop/start does not duplicate handlers or accept the first mount ACK", () => {
  const { socket, client } = setup(); client.start(); assert.equal(socket.joins.length, 1); client.stop(); client.start();
  socket.ack(0, { likesCount: 99 }); socket.ack(1, { likesCount: 3 }); assert.equal(client.getSnapshot().likesCount, 3); assert.equal(socket.handlers.size, 7); client.stop();
});


test("manual retry creates a socket after the initial factory failed", () => {
  const socket = new Socket(); let attempts = 0;
  const client = createTrackRoomClient({ trackId: ID, createSocket: () => {
    if (++attempts === 1) throw new Error("Temporary failure");
    return socket;
  } });
  client.start(); assert.equal(client.getSnapshot().status, "error");
  client.retry(); assert.equal(attempts, 2); socket.ack();
  assert.equal(client.getSnapshot().status, "connected"); client.stop();
});

test("a thrown reconnect stays local and another retry can reconnect", () => {
  const { socket, client } = setup(); socket.ack(); socket.disconnect();
  const connect = socket.connect.bind(socket);
  socket.connect = () => { throw new Error("Transport unavailable"); };
  assert.doesNotThrow(() => client.retry());
  assert.equal(client.getSnapshot().status, "error");
  socket.connect = connect; client.retry(); socket.ack();
  assert.equal(client.getSnapshot().status, "connected"); client.stop();
});

test("a thrown leave cannot skip disconnect or leak handlers and retry timers", () => {
  const { socket, client, timers } = setup(); socket.ack();
  socket.deliver("like:updated", like(3, 9));
  const emit = socket.emit.bind(socket);
  socket.emit = (name, ...args) => { if (name === "track:leave") throw new Error("Transport closed"); return emit(name, ...args); };
  assert.doesNotThrow(() => client.stop());
  assert.equal(socket.connected, false); assert.equal(socket.handlers.size, 0); assert.equal(timers.size, 0);
});


test("late ACK after a failed reconnect cannot reach a disposed socket", () => {
  const { socket, client } = setup(); socket.disconnect();
  socket.connect = () => { throw new Error("Transport unavailable"); };
  client.retry();
  assert.doesNotThrow(() => socket.ack(0, { likesCount: 99 }));
  assert.equal(client.getSnapshot().status, "error"); assert.equal(client.getSnapshot().likesCount, null); client.stop();
});
