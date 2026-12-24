import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mood, labels } from '../src/orbito';
import type { Activity } from '../src/orbito';

const quiet: Activity = {
  transfer: false,
  reminders: false,
  focusing: false,
  playing: false,
  hovered: false,
  lastInteraction: 1000,
  happyUntil: 0,
};

test('Órbito prioriza una copia y los recordatorios sobre música, enfoque y curiosidad', () => {
  const active = {
    ...quiet,
    transfer: true,
    reminders: true,
    focusing: true,
    playing: true,
    hovered: true,
  };
  assert.equal(mood(active, 2000), 'transfer');
  active.transfer = false;
  assert.equal(mood(active, 2000), 'reminder');
  active.reminders = false;
  assert.equal(mood(active, 2000), 'focus');
  active.focusing = false;
  assert.equal(mood(active, 2000), 'music');
  active.playing = false;
  assert.equal(mood(active, 2000), 'curious');
});

test('duerme tras dos minutos sin interacción con Bita y despierta para actividades', () => {
  assert.equal(mood(quiet, 120999), 'calm');
  assert.equal(mood(quiet, 121000), 'sleep');
  assert.equal(mood({ ...quiet, hovered: true }, 121000), 'curious');
  assert.equal(mood({ ...quiet, lastInteraction: 121000 }, 121001), 'calm');
  assert.equal(mood({ ...quiet, playing: true }, 121000), 'music');
});

test('la celebración termina y todos los estados tienen un nombre accesible', () => {
  assert.equal(mood({ ...quiet, happyUntil: 5000 }, 4999), 'happy');
  assert.equal(mood({ ...quiet, happyUntil: 5000 }, 5000), 'calm');
  assert.equal(Object.keys(labels).length, 8);
  for (const label of Object.values(labels)) assert.ok(label.length > 0);
});
