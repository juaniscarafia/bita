import type { FocusStoredState } from '../src/types';
import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { createTimer } from '../src/focus-timer';
test('pausa y continúa sin perder el tiempo restante', () => {
  let time = 0;
  const timer = createTimer({ now: () => time });
  timer.command('toggle');
  time = 10000;
  assert.equal(timer.get().remaining, 1490);
  timer.command('toggle');
  time = 20000;
  assert.equal(timer.get().remaining, 1490);
  timer.command('toggle');
  time = 25000;
  assert.equal(timer.get().remaining, 1485);
});
test('recupera la sesión tras reiniciar y completa una sola vez', () => {
  let saved: FocusStoredState | null = null,
    time = 0,
    completed = 0;
  const options = {
    now: () => time,
    save: (s: FocusStoredState) => (saved = { ...s }),
    onComplete: () => completed++,
  };
  const first = createTimer(options);
  first.command('short');
  first.command('toggle');
  time = 100000;
  const second = createTimer({ ...options, load: () => saved });
  assert.equal(second.get().remaining, 200);
  time = 301000;
  assert.equal(second.get().remaining, 0);
  second.get();
  assert.equal(completed, 1);
  const third = createTimer({ ...options, load: () => saved });
  third.get();
  assert.equal(completed, 1);
});
test('reiniciar y cambiar modo detienen el contador', () => {
  const t = createTimer();
  t.command('toggle');
  assert.equal(t.command('reset').running, false);
  assert.equal(t.command('long').remaining, 900);
  assert.throws(() => t.command('otro'));
});
test('ignora un archivo de estado inválido', () => {
  const t = createTimer({ load: () => ({ mode: 'otro', remaining: -100, endsAt: NaN }) });
  assert.equal(t.get().remaining, 1500);
});
