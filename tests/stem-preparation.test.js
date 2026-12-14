import test from 'node:test';
import assert from 'node:assert/strict';
import { stemPreparation } from '../src/lib/stemPreparation.js';

const rows = (...phases) => phases.map((phase, id) => ({ id, name: `Stem ${id}`, phase }));
test('before a load there is no invented percentage or completion', () => {
  assert.deepEqual(stemPreparation({ status: 'idle' }), { total: 0, ready: 0, failed: 0, complete: false, loading: false, percent: 0 });
});
for (const count of [1, 4]) {
  test(`${count} stems reach 100 only after decoding and final engine readiness`, () => {
    const loadingStems = rows(...Array(count).fill('ready'));
    assert.equal(stemPreparation({ status: 'loading', loadingStems }).percent, 99);
    const final = stemPreparation({ status: 'ready', loadingStems });
    assert.equal(final.percent, 100);
    assert.equal(final.complete, true);
  });
}
test('downloads with unknown sizes and completed downloads awaiting decode stay incomplete', () => {
  const loadingStems = [{ phase: 'loading', loadedBytes: 200000, totalBytes: null }, { phase: 'decoding', loadedBytes: 100, totalBytes: 100 }];
  const result = stemPreparation({ status: 'loading', loadingStems });
  assert.equal(result.ready, 0);
  assert.equal(result.percent, 0);
});
test('overall readiness uses real decoded stems rather than simulated elapsed time', () => {
  for (let ready = 0; ready < 4; ready++) {
    const result = stemPreparation({ status: 'loading', loadingStems: rows(...Array(ready).fill('ready'), ...Array(4 - ready).fill('loading')) });
    assert.equal(result.percent, ready * 25);
  }
});
for (const phases of [['ready', 'ready', 'error', 'ready'], ['error', 'error']]) {
  test(`failed audio never reports a successful 100% (${phases.join(',')})`, () => {
    const result = stemPreparation({ status: 'ready', loadingStems: rows(...phases) });
    assert.equal(result.complete, false);
    assert.ok(result.percent < 100);
    assert.equal(result.failed, phases.filter(p => p === 'error').length);
  });
}
test('individual retry keeps completed stems and does not become a new full load', () => {
  const result = stemPreparation({ status: 'ready', retrying: ['3'], loadingStems: rows('ready', 'ready', 'ready', 'loading') });
  assert.equal(result.loading, false);
  assert.equal(result.ready, 3);
  assert.equal(result.percent, 75);
});
test('an empty ready engine cannot be announced as a complete mix', () => {
  assert.equal(stemPreparation({ status: 'ready', loadingStems: [] }).complete, false);
});
