import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "../src/auth/next.js";
import { decodeSharedMix, encodeSharedMix, MAX_MIX_TOKEN_LENGTH, sharedMixHash } from "../src/lib/sharedMix.js";

const trackId = "1234567890abcdef12345678";
const channels = Array.from({ length: 4 }, (_, index) => [
  String(index + 1).repeat(24),
  index === 0 ? 0 : 0.35,
  index === 1,
  index === 2,
]);
const snapshot = {
  masterVolume: 0.76,
  loop: { start: 30, end: 42, enabled: true },
  stems: channels.map(([id, volume, muted, solo]) => ({ id, volume, muted, solo, audioUrl: "local-audio.wav" })),
};

const tokenFor = (data) => Buffer.from(JSON.stringify(data), "utf8").toString("base64url");

test("mix links round-trip gains, stable identifiers, toggles and loop markers", () => {
  const token = encodeSharedMix(snapshot);
  assert.equal(decodeSharedMix(token).masterVolume, 0.76);
  assert.deepEqual(decodeSharedMix(token).loop, snapshot.loop);
  assert.deepEqual([...decodeSharedMix(token).stems], channels.map(([id, volume, muted, solo]) =>
    [id, { volume, muted, solo }]));
  assert.equal(Buffer.from(token, "base64url").toString().includes("local-audio.wav"), false);
  assert.equal(sharedMixHash(trackId, snapshot), `#/tracks/${trackId}?mix=${token}`);
  assert.equal(sharedMixHash("https://external.example", snapshot), null);
});

test("links with an unfinished or disabled loop preserve the saved markers", () => {
  for (const loop of [{ start: 0, end: null, enabled: false }, { start: 0, end: 17, enabled: false }]) {
    assert.deepEqual(decodeSharedMix(encodeSharedMix({ ...snapshot, loop })).loop, loop);
  }
});

test("rejects malformed tokens and settings rather than applying part of an invalid payload", () => {
  const invalid = [
    [2, 1, null, channels],
    [1, 2, null, channels],
    [1, 1, null, [...channels, channels[0]]],
    [1, 1, null, [channels[0], channels[0]]],
    [1, 1, null, [["wrong-id", -4, true, false]]],
    [1, 1, null, [[channels[0][0], 0.35, "true", false]]],
    [1, 1, null, []],
    [1, 1, [-1, 30, true], channels],
    [1, 1, [42, 30, true], channels],
    [1, 1, [30, null, true], channels],
  ];
  for (const payload of invalid) assert.equal(decodeSharedMix(tokenFor(payload)), null);
  for (const token of ["", "%", "bad", "a".repeat(MAX_MIX_TOKEN_LENGTH + 1)]) {
    assert.equal(decodeSharedMix(token), null);
  }
});

test("auth preserves a long valid mix link and restricts the redirect to the app", () => {
  const hash = sharedMixHash(trackId, snapshot);
  assert.ok(hash.length > 200);
  assert.equal(safeNext(hash), hash);
  assert.equal(safeNext(hash.replace("#", "https://external.example/#")), "#/");
  assert.equal(safeNext(`#/tracks/${trackId}?mix=${"a".repeat(225)}`), "#/");
  assert.equal(safeNext(`#/tracks/${trackId}`), `#/tracks/${trackId}`);
});
