import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";
import { createTrackRoomClient } from "../src/realtime/trackRoomClient.js";

const ID = "507f1f77bcf86cd799439011", PRIVATE = "507f1f77bcf86cd799439012";
async function until(fn) { const end = Date.now() + 5000; while (!fn()) { if (Date.now() > end) throw new Error("Condition timed out"); await new Promise((r) => setTimeout(r, 10)); } }
async function fixture(t) {
  const http = createServer(), io = new Server(http);
  const rooms = new Map(), clients = [], metrics = { joins: 0 };
  io.use((socket, next) => {
    if (socket.handshake.auth?.token !== undefined && socket.handshake.auth.token !== "fixture-owner") return next(Object.assign(new Error("Denied"), { data: { code: "UNAUTHENTICATED" } }));
    next();
  });
  function leave(socket) {
    const id = socket.data.trackId, room = rooms.get(id); socket.data.trackId = null;
    if (!room?.members.delete(socket.id)) return;
    socket.leave("track:" + id);
    if (!room.members.size) rooms.delete(id);
    else io.to("track:" + id).emit("listeners:count", { trackId: id, epoch: room.epoch, seq: ++room.listenersSeq, count: room.members.size });
  }
  io.on("connection", (socket) => {
    socket.on("track:join", ({ trackId }, ack) => {
      metrics.joins++;
      if (![ID, PRIVATE].includes(trackId) || (trackId === PRIVATE && socket.handshake.auth?.token !== "fixture-owner")) return ack({ ok: false, error: { code: "NOT_FOUND" } });
      if (socket.data.trackId !== trackId) leave(socket);
      if (!rooms.has(trackId)) rooms.set(trackId, { epoch: randomUUID(), members: new Set(), listenersSeq: 0, likesSeq: 0, likesCount: 0 });
      const room = rooms.get(trackId); socket.data.trackId = trackId;
      if (!room.members.has(socket.id)) { room.members.add(socket.id); socket.join("track:" + trackId); io.to("track:" + trackId).emit("listeners:count", { trackId, epoch: room.epoch, seq: ++room.listenersSeq, count: room.members.size }); }
      ack({ ok: true, data: { trackId, epoch: room.epoch, listenersCount: room.members.size, likesCount: room.likesCount, listenersSeq: room.listenersSeq, likesSeq: room.likesSeq } });
    });
    socket.on("track:leave", ({ trackId }, ack) => { const left = socket.data.trackId === trackId; if (left) leave(socket); ack({ ok: true, data: { trackId, left } }); });
    socket.on("disconnect", () => leave(socket));
  });
  await new Promise((r) => http.listen(0, "127.0.0.1", r));
  t.after(async () => { clients.forEach((c) => c.controller.stop()); await new Promise((r) => io.close(r)); if (http.listening) await new Promise((r) => http.close(r)); });
  function make(trackId = ID, token) {
    let socket;
    const controller = createTrackRoomClient({ trackId, createSocket: () => {
      socket = connect("http://127.0.0.1:" + http.address().port, { autoConnect: false, forceNew: true,
        auth: token === undefined ? {} : { token }, reconnectionDelay: 10, reconnectionDelayMax: 20, randomizationFactor: 0 }); return socket;
    } });
    controller.start(); const item = { controller, get socket() { return socket; } }; clients.push(item); return item;
  }
  return { io, rooms, metrics, make };
}
test("real Socket.IO loopback: two connections, Like counts, leave and final room cleanup", async (t) => {
  const f = await fixture(t), a = f.make(); await until(() => a.controller.getSnapshot().status === "connected");
  const b = f.make(); await until(() => a.controller.getSnapshot().listenersCount === 2 && b.controller.getSnapshot().listenersCount === 2);
  const room = f.rooms.get(ID); room.likesCount = 3;
  f.io.to("track:" + ID).emit("like:updated", { trackId: ID, epoch: room.epoch, seq: ++room.likesSeq, likesCount: 3 });
  await until(() => a.controller.getSnapshot().likesCount === 3 && b.controller.getSnapshot().likesCount === 3);
  assert.equal("likedByMe" in a.controller.getSnapshot(), false); b.controller.stop(); await until(() => a.controller.getSnapshot().listenersCount === 1);
  a.controller.stop(); await until(() => f.rooms.size === 0);
});
test("real Socket.IO loopback: transport reconnect explicitly rejoins with a fresh snapshot", async (t) => {
  const f = await fixture(t), a = f.make(); await until(() => a.controller.getSnapshot().status === "connected");
  const epoch = a.controller.getSnapshot().epoch; a.socket.io.engine.close();
  await until(() => f.metrics.joins >= 2 && a.controller.getSnapshot().status === "connected");
  assert.notEqual(a.controller.getSnapshot().epoch, epoch); assert.equal(a.controller.getSnapshot().listenersCount, 1);
});
test("real Socket.IO loopback: guest private denial and owner-only private snapshot", async (t) => {
  const f = await fixture(t), guest = f.make(PRIVATE), owner = f.make(PRIVATE, "fixture-owner");
  await until(() => guest.controller.getSnapshot().status === "unavailable" && owner.controller.getSnapshot().status === "connected");
  assert.equal(owner.controller.getSnapshot().listenersCount, 1);
});
test("real Socket.IO loopback: invalid auth never becomes a guest session", async (t) => {
  const f = await fixture(t), bad = f.make(ID, "invalid-fixture-token");
  await until(() => bad.controller.getSnapshot().status === "auth-expired"); assert.equal(f.metrics.joins, 0);
});
test("real Socket.IO loopback: revocation/expiry invalidate membership", async (t) => {
  const f = await fixture(t), a = f.make(); await until(() => a.controller.getSnapshot().status === "connected");
  f.io.to("track:" + ID).emit("track:unavailable", { trackId: ID, code: "NOT_FOUND" });
  await until(() => a.controller.getSnapshot().status === "unavailable" && f.rooms.size === 0);
  const b = f.make(ID, "fixture-owner"); await until(() => b.controller.getSnapshot().status === "connected");
  f.io.to("track:" + ID).emit("auth:expired", { code: "UNAUTHENTICATED" });
  await until(() => b.controller.getSnapshot().status === "auth-expired" && f.rooms.size === 0);
});
