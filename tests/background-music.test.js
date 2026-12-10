import test from "node:test";
import assert from "node:assert/strict";
import { BackgroundMusic } from "../src/audio/BackgroundMusic.js";
import { createAudioFocus } from "../src/audio/AudioFocus.js";
import { TrackPreview } from "../src/audio/TrackPreview.js";
import { backgroundSources } from "../src/audio/backgroundSources.js";

const flush = () => new Promise(resolve => setImmediate(resolve));
const sources = { dark: { url: "/dark.mp3", volume: .08 }, light: { url: "/light.mp3", volume: .08 }, seasonal: { url: "/seasonal.mp3", volume: .11 } };
class Media extends EventTarget {
  src = ""; paused = true; currentTime = 0; ended = false; seeking = false;
  playCount = 0; pauseCount = 0; autoReady = true;
  load() { if (this.src && this.autoReady) queueMicrotask(() => this.dispatchEvent(new Event("canplay"))); }
  async play() {
    this.playCount++;
    if (this.failure) throw this.failure;
    if (this.wait) await this.wait;
    this.paused = false;
  }
  pause() { this.paused = true; this.pauseCount++; }
  removeAttribute(name) { if (name === "src") this.src = ""; }
}
function fixture(t, options = {}) {
  const media = [], focus = createAudioFocus();
  const player = new BackgroundMusic({ sources, focus, makeAudio: () => { const item = new Media(); options.prepare?.(item, media.length); media.push(item); return item; }, ...options });
  t.after(() => player.unmount());
  player.configure({ theme: "dark", route: "studio-explore" });
  return { player, media, focus };
}
const track = { _id: "fixture", isPublic: true, stems: [{ audioUrl: "https://audio.example.invalid/stem.mp3", duration: 20 }] };

test("initial navigation starts at zero and uses one fixed-volume looping native media element", async t => {
  const { player, media } = fixture(t);
  assert.equal(media.length, 0);
  player.mount(); await flush();
  assert.equal(media.length, 1);
  assert.equal(media[0].src, sources.dark.url);
  assert.equal(media[0].loop, true);
  assert.equal(media[0].autoplay, true);
  assert.equal(media[0].volume, .08);
  assert.equal(media[0].currentTime, 0);
  assert.equal(player.getSnapshot().status, "playing");
});
test("all regular routes preserve the same stream and position rather than restarting", async t => {
  const { player, media } = fixture(t); player.mount(); await flush();
  media[0].currentTime = 11;
  for (const route of ["list", "upload", "my-tracks", "my-collection", "my-mixes", "profile", "account", "register", "studio-explore"]) player.configure({ theme: "dark", route });
  assert.equal(media.length, 1); assert.equal(media[0].currentTime, 11); assert.equal(media[0].playCount, 1);
});
test("the off preference and a direct mixer visit do not create or fetch background audio", t => {
  const a = fixture(t, { enabled: false }); a.player.mount(); assert.equal(a.media.length, 0); assert.equal(a.player.getSnapshot().status, "off");
  const b = fixture(t); b.player.configure({ theme: "dark", route: "detail" }); b.player.mount(); assert.equal(b.media.length, 0); assert.equal(b.player.getSnapshot().status, "mixer");
});
test("preview yields synchronously only when ready to play, then resumes ambience at its paused position", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush(); media[0].currentTime = 7;
  const item = new Media(); item.autoReady = false;
  const basePlay = item.play.bind(item);
  item.play = async () => { assert.equal(media[0].paused, true, "ambience must pause before preview play"); return basePlay(); };
  const preview = new TrackPreview(() => item, focus); t.after(() => preview.stop());
  preview.select(track); await flush(); assert.equal(media[0].paused, false, "metadata loading need not interrupt ambience");
  item.dispatchEvent(new Event("canplay")); await flush();
  assert.equal(player.getSnapshot().status, "preview"); assert.equal(media[0].paused, true); assert.equal(item.paused, false);
  preview.stop(); await flush(); assert.equal(item.paused, true); assert.equal(media[0].paused, false); assert.equal(media[0].currentTime, 7);
});
test("overlapping preview leases release independently and duplicate cleanup cannot start ambience early", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush();
  const a = focus.acquire(), b = focus.acquire(); assert.equal(media[0].paused, true);
  a(); a(); await flush(); assert.equal(media[0].paused, true); assert.equal(player.getSnapshot().status, "preview");
  b(); await flush(); assert.equal(media[0].paused, false); assert.equal(focus.busy(), false);
});
test("preview errors and autoplay denial release the focus lease", async t => {
  for (const name of ["NotAllowedError", "Error"]) {
    const { player, media, focus } = fixture(t); player.mount(); await flush();
    const preview = new TrackPreview(() => { const a = new Media(); a.failure = new DOMException("fixture", name); return a; }, focus);
    preview.select(track); await flush(); assert.equal(focus.busy(), false); assert.equal(media[0].paused, false); preview.stop(); player.unmount();
  }
});
test("entering either mixer pauses and rewinds; leaving restarts the active theme at zero", async t => {
  for (const route of ["detail", "mixer"]) {
    const { player, media } = fixture(t); player.mount(); await flush(); media[0].currentTime = 12;
    player.configure({ theme: "dark", route }); assert.equal(media[0].paused, true); assert.equal(media[0].currentTime, 0);
    player.configure({ theme: "dark", route: "upload" }); await flush(); assert.equal(media[0].paused, false); assert.equal(media[0].currentTime, 0);
    player.unmount();
  }
});
test("preview completion cannot restart ambience while mixer owns the page", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush(); const release = focus.acquire();
  player.configure({ theme: "dark", route: "detail" }); release(); await flush(); assert.equal(media[0].paused, true); assert.equal(player.getSnapshot().status, "mixer");
  player.configure({ theme: "dark", route: "studio-explore" }); await flush(); assert.equal(media[0].paused, false); assert.equal(media[0].currentTime, 0);
});
test("toggling off during a preview persists until explicitly enabled and never leaks music into mixer", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush(); const release = focus.acquire();
  player.setEnabled(false); release(); await flush(); assert.equal(media[0].paused, true); assert.equal(player.getSnapshot().enabled, false);
  player.configure({ theme: "dark", route: "detail" }); player.setEnabled(true); await flush(); assert.equal(media[0].paused, true);
  player.setEnabled(false); player.configure({ theme: "dark", route: "list" }); await flush(); assert.equal(media[0].paused, true);
});
test("theme change releases the previous media and starts the new MP3 from zero", async t => {
  const { player, media } = fixture(t); player.mount(); await flush(); media[0].currentTime = 14;
  for (const theme of ["light", "seasonal"]) { player.configure({ theme, route: "list" }); await flush(); const a=media.at(-1); assert.equal(a.src,sources[theme].url); assert.equal(a.currentTime,0); assert.equal(a.volume,sources[theme].volume); }
  assert.ok(media.slice(0,-1).every(a=>a.paused && a.src === ""));
});
test("switching theme in mixer does not download it until exit", async t => {
  const { player, media } = fixture(t); player.mount(); await flush(); player.configure({ theme:"light",route:"detail" });
  assert.equal(media.length,1); assert.equal(media[0].src,""); player.configure({ theme:"light",route:"list" }); await flush(); assert.equal(media.length,2); assert.equal(media[1].currentTime,0);
});
test("browser autoplay denial is recoverable and explicit retry invokes play synchronously", async t => {
  const { player, media } = fixture(t,{prepare:a=>{a.failure=new DOMException("activation required","NotAllowedError");}}); player.mount(); await flush();
  assert.equal(player.getSnapshot().status,"blocked"); media[0].failure=null; player.retry(); assert.equal(media[0].playCount,2); await flush(); assert.equal(player.getSnapshot().status,"playing");
});
test("a late play acknowledgement cannot resurrect music after mute, mixer entry or unmount", async t => {
  for(const action of [p=>p.setEnabled(false),p=>p.configure({theme:"dark",route:"detail"}),p=>p.unmount()]) {
    let resolve; const wait=new Promise(done=>{resolve=done}); const {player,media}=fixture(t,{prepare:a=>{a.wait=wait;}}); player.mount(); action(player); resolve(); await flush(); assert.equal(media[0].paused,true);
  }
});
test("old rejection cannot overwrite a newer theme and repeated sync does not stack play requests", async t => {
  let reject; const wait=new Promise((_,fail)=>{reject=fail}); const {player,media}=fixture(t,{prepare:(a,i)=>{if(!i)a.wait=wait;}});
  player.mount(); player.configure({theme:"dark",route:"list"}); player.retry(); assert.equal(media[0].playCount,1);
  player.configure({theme:"light",route:"list"}); await flush(); reject(new Error("old request")); await flush(); assert.equal(player.getSnapshot().status,"playing"); assert.equal(media[1].paused,false);
});
test("failed media can retry and unmount removes the focus subscriber and releases the source", async t => {
  const {player,media,focus}=fixture(t); player.mount(); await flush(); media[0].dispatchEvent(new Event("error")); assert.equal(player.getSnapshot().status,"error");
  player.retry(); await flush(); assert.equal(player.getSnapshot().status,"playing"); player.unmount(); assert.equal(media[0].src,""); assert.equal(media[0].paused,true);
  const count=media.length,release=focus.acquire(); release(); await flush(); assert.equal(media.length,count);
});
test("StrictMode mount/cleanup/remount gets a fresh source without an old completion changing it", async t => {
  let resolve;const wait=new Promise(done=>{resolve=done}); const {player,media}=fixture(t,{prepare:(a,i)=>{if(!i)a.wait=wait;}});player.mount();player.unmount();player.mount();await flush();resolve();await flush();assert.equal(media.length,2);assert.equal(media[0].paused,true);assert.equal(media[1].paused,false);
});
test("all three source files have distinct URLs and low fixed gains without a user volume API",()=>{
  assert.equal(new Set(Object.values(backgroundSources).map(s=>s.url)).size,3);
  for(const source of Object.values(backgroundSources)){assert.match(source.url,/\.mp3$/);assert.ok(source.volume>0&&source.volume<=.3);}
  assert.equal(typeof BackgroundMusic.prototype.setVolume,"undefined");
});


test("selected Explore holds ambience through the debounce gap and slow next-Track readiness", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { player, media, focus } = fixture(t); player.mount(); await flush();
  const streams = [];
  const preview = new TrackPreview(() => {
    const a = new Media(); if (streams.length) a.autoReady = false;
    streams.push(a); return a;
  }, focus);
  const leave = preview.reserveSelection(); t.after(leave);
  preview.select(track); await flush(); assert.equal(streams[0].paused, false);
  preview.stop(); // Current hook cleanup when the selected Track changes.
  setTimeout(() => preview.select({ ...track, _id: "next" }), 180);
  t.mock.timers.tick(179); await flush();
  assert.equal(media[0].playCount, 1); assert.equal(media[0].paused, true);
  t.mock.timers.tick(1); await flush();
  t.mock.timers.tick(5000); await flush();
  assert.equal(preview.getSnapshot().status, "loading");
  assert.equal(media[0].playCount, 1); assert.equal(media[0].paused, true);
  streams[1].dispatchEvent(new Event("canplay")); await flush();
  assert.equal(preview.getSnapshot().status, "playing");
  assert.equal(media[0].playCount, 1); assert.equal(media[0].paused, true);
  leave(); await flush();
  assert.equal(streams[1].paused, true); assert.equal(media[0].playCount, 2); assert.equal(media[0].paused, false);
});
test("rapid Track switches and failed previews cannot insert background playback while a selection remains", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush();
  const streams = [];
  const preview = new TrackPreview(() => { const a = new Media(); streams.push(a); return a; }, focus);
  const leave = preview.reserveSelection(); t.after(leave);
  for (let index = 0; index < 12; index++) {
    preview.stop(); preview.select({ ...track, _id: String(index) }); await flush();
    if (index % 2) streams.at(-1).dispatchEvent(new Event("error"));
    await flush();
    assert.equal(media[0].playCount, 1); assert.equal(media[0].paused, true);
    assert.equal(player.getSnapshot().status, "preview");
  }
  leave(); await flush(); assert.equal(focus.busy(), false); assert.equal(media[0].playCount, 2);
});
test("old duplicate selection cleanup cannot stop a later Explore selection", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush();
  const streams = [];
  const preview = new TrackPreview(() => { const a = new Media(); streams.push(a); return a; }, focus);
  const oldLeave = preview.reserveSelection(); preview.select(track); await flush(); oldLeave(); await flush();
  const leave = preview.reserveSelection(); t.after(leave);
  preview.select({ ...track, _id: "new-visit" }); await flush();
  oldLeave(); await flush();
  assert.equal(streams.at(-1).paused, false); assert.equal(media[0].paused, true);
  assert.equal(focus.busy(), true);
  leave(); await flush(); assert.equal(focus.busy(), false);
});
test("leaving a selected reel stops sources before ambience resumes, and late canplay stays cancelled", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush();
  const source = new Media(); source.autoReady = false;
  const preview = new TrackPreview(() => source, focus);
  const leave = preview.reserveSelection(); preview.select(track); await flush();
  const backgroundPlay = media[0].play.bind(media[0]);
  media[0].play = async () => { assert.equal(source.paused, true); assert.equal(source.src, ""); return backgroundPlay(); };
  leave(); source.dispatchEvent(new Event("canplay")); await flush();
  assert.equal(source.playCount, 0); assert.equal(media[0].paused, false); assert.equal(focus.busy(), false);
});


test("selection cleanup followed by mixer navigation never briefly restarts ambience", async t => {
  const { player, media, focus } = fixture(t); player.mount(); await flush();
  const preview = new TrackPreview(() => new Media(), focus);
  const leave = preview.reserveSelection(); preview.select(track); await flush();
  const calls = media[0].playCount;
  leave(); // Old route layout cleanup happens before the new route layout setup.
  player.configure({ theme: "dark", route: "detail" });
  await flush();
  assert.equal(media[0].playCount, calls); assert.equal(media[0].paused, true);
  player.configure({ theme: "dark", route: "studio-explore" }); await flush();
  assert.equal(media[0].playCount, calls + 1);
});
