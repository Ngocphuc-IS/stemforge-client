import test from 'node:test';
import assert from 'node:assert/strict';
import { subscribeInsightRefresh } from '../src/lib/insightRefresh.js';
function fixture() {
  const win = new EventTarget(), doc = new EventTarget(); doc.hidden = false;
  let time = 0, calls = 0, tick, cancelled = false;
  const stop = subscribeInsightRefresh(() => calls++, { win, doc, now: () => time,
    repeat: (callback, ms) => { assert.equal(ms, 30000); tick = callback; return 42; },
    cancel: id => { assert.equal(id, 42); cancelled = true; } });
  return { win, doc, stop, tick: () => tick(), advance: ms => time += ms,
    get calls() { return calls; }, get cancelled() { return cancelled; } };
}
test('tab focus and visibility coalesce without duplicate fetch storms', () => {
  const f = fixture(); f.win.dispatchEvent(new Event('focus')); f.doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(f.calls, 1); f.advance(3000); f.win.dispatchEvent(new Event('focus')); assert.equal(f.calls, 2); f.stop();
});
test('hidden tabs neither poll nor refresh; returning to the tab fetches current data', () => {
  const f = fixture(); f.doc.hidden = true; f.tick(); f.win.dispatchEvent(new Event('focus')); assert.equal(f.calls, 0);
  f.doc.hidden = false; f.doc.dispatchEvent(new Event('visibilitychange')); assert.equal(f.calls, 1);
  f.advance(30000); f.tick(); assert.equal(f.calls, 2); f.stop();
});
test('unmount removes listeners and timer; an already queued callback stays inert', () => {
  const f = fixture(); f.stop(); assert.equal(f.cancelled, true); f.win.dispatchEvent(new Event('focus'));
  f.doc.dispatchEvent(new Event('visibilitychange')); f.tick(); assert.equal(f.calls, 0);
});
