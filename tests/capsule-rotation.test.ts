import type { CompactMode } from '../src/types';
import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { createRotation } from '../src/capsule-rotation';
test('recorre los modos en orden respetando el intervalo', () => {
  const r = createRotation(10000),
    modes: CompactMode[] = ['music', 'weather', 'date', 'event'];
  assert.equal(r.step(0, modes), 'music');
  assert.equal(r.step(9999, modes), 'music');
  assert.equal(r.step(10000, modes), 'weather');
  assert.equal(r.step(20000, modes), 'date');
  assert.equal(r.step(30000, modes), 'event');
  assert.equal(r.step(40000, modes), 'music');
});
test('no avanza durante la pausa y retoma sin salto tras mucho tiempo', () => {
  const r = createRotation(5000),
    modes: CompactMode[] = ['music', 'date'];
  r.step(0, modes);
  r.step(4000, modes, true);
  assert.equal(r.step(60000, modes, true), 'music');
  assert.equal(r.step(90000, modes, false), 'music');
  assert.equal(r.step(94999, modes), 'music');
  assert.equal(r.step(95000, modes), 'date');
});
test('omite modos no disponibles y admite solo fecha', () => {
  const r = createRotation(5000);
  assert.equal(r.step(0, ['date']), 'date');
  assert.equal(r.step(5000, ['date']), 'date');
  assert.equal(r.step(6000, ['weather', 'date']), 'date');
  assert.equal(r.step(10000, ['weather', 'date']), 'weather');
  assert.equal(r.step(11000, ['date']), 'date');
  assert.equal(r.step(12000, []), 'date');
});
