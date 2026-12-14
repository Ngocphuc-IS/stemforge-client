import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const bootstrap = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
function boot(saved, blocked = false) {
  const root = { dataset: {}, style: {} }, meta = {};
  runInNewContext(bootstrap, {
    localStorage: { getItem() { if (blocked) throw Error('Blocked'); return saved; } },
    document: { documentElement: root, querySelector: () => meta },
  });
  return { appearance: root.dataset.appearance, scheme: root.style.colorScheme, color: meta.content };
}
test('first visit paints Light before React or storage initialization', () => {
  assert.deepEqual(boot(null), { appearance: 'light', scheme: 'light', color: '#f2f6fa' });
});
test('blocked storage and unknown preferences remain usable in Light', () => {
  assert.equal(boot(null, true).appearance, 'light');
  assert.equal(boot('invalid').appearance, 'light');
});
for (const preference of ['dark', 'light', 'seasonal']) {
  test(`an existing ${preference} preference is preserved before paint`, () => {
    const expected = preference === 'seasonal' ? new Date().getMonth() === 11 ? 'christmas' : 'light' : preference;
    assert.equal(boot(preference).appearance, expected);
    assert.equal(boot(preference).scheme, expected === 'dark' ? 'dark' : 'light');
  });
}
for (const [saved, current] of [['studio', 'dark'], ['standard', 'light'], ['christmas', 'seasonal'], ['auto', 'seasonal']]) {
  test(`legacy preference ${saved} matches the current ${current} selection`, () => {
    assert.equal(boot(saved).appearance, boot(current).appearance);
  });
}
