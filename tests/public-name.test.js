import test from "node:test";
import assert from "node:assert/strict";
import { publicName } from "../src/lib/publicName.js";
import { getExploreTracks, setExploreTracks, invalidateExploreTracks } from "../src/lib/exploreTracksCache.js";

test("public credits prefer the current trimmed profile display name without changing username", () => {
  const user = { username: "login_identity", displayName: "  Stage Composer  " };
  assert.equal(publicName(user), "Stage Composer");
  assert.equal(user.username, "login_identity");
});

test("legacy, missing and cleared names keep a readable username fallback", () => {
  for (const displayName of [undefined, null, "", "   "]) {
    assert.equal(publicName({ username: "legacy", displayName }), "legacy");
  }
  assert.equal(publicName(null), "Unknown author");
  assert.equal(publicName(undefined, "Historical comment author"), "Historical comment author");
});

test("Unicode and markup-like display names remain plain text without rewriting identity", () => {
  assert.equal(publicName({ username: "login", displayName: "Nguy\u1ec5n \ud83c\udfb5" }), "Nguy\u1ec5n \ud83c\udfb5");
  assert.equal(publicName({ displayName: "<script>example</script>" }), "<script>example</script>");
});

test("profile save invalidates cached Explore metadata so the next visit fetches updated credits", () => {
  invalidateExploreTracks();
  try {
    assert.equal(getExploreTracks(), undefined);
    const tracks = [{ artist: { username: "login", displayName: "Before edit" } }];
    setExploreTracks(tracks);
    assert.equal(getExploreTracks(), tracks);
    invalidateExploreTracks();
    assert.equal(getExploreTracks(), undefined);
    const refreshed = [{ artist: { username: "login", displayName: "After edit" } }];
    setExploreTracks(refreshed);
    assert.equal(publicName(getExploreTracks()[0].artist), "After edit");
    setExploreTracks([]);
    assert.deepEqual(getExploreTracks(), []);
  } finally { invalidateExploreTracks(); }
});
