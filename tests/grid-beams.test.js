import test from 'node:test';
import assert from 'node:assert/strict';
import { GRID_CELL, spawnBeam, advanceBeams } from '../src/lib/gridBeams.js';

for (const vertical of [true, false]) {
  test(`beams follow the shared ${GRID_CELL}px lattice (${vertical ? 'vertical' : 'horizontal'})`, () => {
    const values = [vertical ? .1 : .9, .1, .5, .5, .5, .5];
    const beam = spawnBeam(360, 800, () => values.shift());
    assert.equal(beam.vertical, vertical);
    assert.equal((beam.line + 1) % GRID_CELL, 0);
    assert.ok(beam.line > 0 && beam.line < (vertical ? 360 : 800));
    assert.equal(beam.direction, 1);
    assert.equal(beam.position, -60);
    assert.equal(beam.speed, 155);
    assert.equal(beam.length, 70);
    assert.equal(beam.color, 1);
  });
}
test('reverse beams start beyond the viewport and travel towards it', () => {
  const beam = spawnBeam(1200, 800, () => .9);
  assert.equal(beam.position, 1260);
  assert.equal(beam.direction, -1);
  assert.ok(advanceBeams([beam], .05, 1200, 800)[0].position < beam.position);
});
test('a backgrounded tab cannot produce an unbounded time jump', () => {
  const beam = { vertical: false, position: 100, direction: 1, speed: 200 };
  assert.equal(advanceBeams([beam], 300, 1200, 800)[0].position, 110);
  assert.equal(advanceBeams([beam], -1, 1200, 800)[0].position, 100);
  assert.equal(beam.position, 100);
});
test('beams release resources after leaving either edge on either axis', () => {
  for (const vertical of [true, false]) {
    for (const direction of [-1, 1]) {
      const position = direction < 0 ? -69 : (vertical ? 800 : 1200) + 69;
      assert.deepEqual(advanceBeams([{ vertical, direction, position, speed: 200 }], .05, 1200, 800), []);
    }
  }
});
test('small viewports still produce finite coordinates and supported palette indexes', () => {
  for (const value of [0, .49, .99]) {
    const beam = spawnBeam(1, 1, () => value);
    assert.ok(Number.isFinite(beam.line));
    assert.ok(beam.color >= 0 && beam.color <= 2);
  }
});


test('grid camera motion is continuous, bounded and returns to its original phase', async () => {
 const { gridOffset } = await import('../src/lib/gridBeams.js');
 assert.equal(gridOffset(0),0);assert.ok(Math.abs(gridOffset(3.5)-24)<1e-10);
 assert.ok(Math.abs(gridOffset(10.5)+24)<1e-10);assert.ok(Math.abs(gridOffset(14))<1e-10);
 for(let t=0;t<28;t+=.1){assert.ok(Math.abs(gridOffset(t))<=24);assert.ok(Math.abs(gridOffset(t+.01)-gridOffset(t))<.12);}
});
