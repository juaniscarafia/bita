import type { CalendarEvent } from '../src/types';
import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { createEvents } from '../src/calendar-events';
const input = { title: 'Reunión', start: 3600000, reminderMinutes: 10 };
test('guarda, edita, elimina y permite deshacer', () => {
  let saved: CalendarEvent[] = [];
  const s = createEvents({ now: () => 0, save: (data: CalendarEvent[]) => (saved = data) });
  const [event] = s.command('upsert', input);
  assert.equal(saved.length, 1);
  s.command('upsert', { ...event, title: 'Otra reunión' });
  assert.equal(s.command('list').length, 1);
  s.command('remove', event.id);
  assert.equal(s.command('list').length, 0);
  s.command('undo');
  assert.equal(s.command('list')[0].title, 'Otra reunión');
});
test('avisa una sola vez y conserva esa marca al reiniciar', () => {
  let time = 0,
    saved: CalendarEvent[] = [],
    notices = 0;
  const opts = {
    now: () => time,
    save: (data: CalendarEvent[]) => (saved = JSON.parse(JSON.stringify(data))),
    onReminder: () => notices++,
  };
  const s = createEvents(opts);
  s.command('upsert', input);
  time = 3000000;
  s.tick();
  s.tick();
  assert.equal(notices, 1);
  const restored = createEvents({ ...opts, load: () => saved });
  restored.tick();
  assert.equal(notices, 1);
});
test('al reprogramar permite un nuevo aviso', () => {
  let time = 0,
    notices = 0;
  const s = createEvents({ now: () => time, onReminder: () => notices++ });
  const [e] = s.command('upsert', input);
  time = 3000000;
  s.tick();
  s.command('upsert', { ...e, start: 7200000 });
  time = 6600000;
  s.tick();
  assert.equal(notices, 2);
});
test('no avisa eventos viejos al abrir, ni acepta fechas pasadas', () => {
  let notices = 0;
  const s = createEvents({
    now: () => 10000000,
    load: () => [{ ...input, id: 'old' }],
    onReminder: () => notices++,
  });
  s.tick();
  assert.equal(notices, 0);
  assert.throws(() => s.command('upsert', input), /futuras/);
  assert.throws(() => s.command('upsert', { ...input, start: Infinity }));
});
test('un fallo al guardar no modifica los eventos existentes', () => {
  const s = createEvents({
    now: () => 0,
    save: () => {
      throw Error('disco');
    },
  });
  assert.throws(() => s.command('upsert', input));
  assert.equal(s.command('list').length, 0);
});
test('el recordatorio pendiente sobrevive al reinicio hasta reconocerlo', () => {
  let saved: CalendarEvent[] = [],
    time = 0;
  const options = {
    now: () => time,
    save: (data: CalendarEvent[]) => (saved = JSON.parse(JSON.stringify(data))),
  };
  const s = createEvents(options);
  const [event] = s.command('upsert', input);
  time = 3000000;
  s.tick();
  const restored = createEvents({ ...options, load: () => saved });
  assert.equal(restored.command('list')[0].reminderPending, true);
  restored.command('acknowledge', event.id);
  const reopened = createEvents({ ...options, load: () => saved });
  assert.equal(reopened.command('list')[0].reminderPending, false);
  reopened.tick();
  assert.equal(reopened.command('list')[0].reminderPending, false);
});
test('tras una ausencia larga conserva el aviso sin repetir una notificación antigua', () => {
  let time = 0,
    notifications = 0;
  const s = createEvents({ now: () => time, onReminder: () => notifications++ });
  s.command('upsert', input);
  time = 86400000;
  s.tick();
  assert.equal(notifications, 0);
  assert.equal(s.command('list')[0].reminderPending, true);
});
test('varios pendientes se reconocen por separado y reprogramar retira el aviso anterior', () => {
  let time = 0;
  const s = createEvents({ now: () => time });
  const [a] = s.command('upsert', input);
  const b = s.command('upsert', { ...input, title: 'Otro' }).find((e) => e.id !== a.id)!;
  time = 3000000;
  s.tick();
  s.command('acknowledge', a.id);
  assert.equal(s.command('list').filter((e) => e.reminderPending).length, 1);
  s.command('upsert', { ...b, start: 7200000 });
  assert.equal(s.command('list').filter((e) => e.reminderPending).length, 0);
});
test('daily de lunes a viernes avisa cada día y elimina toda la serie', () => {
  const at = (d: number, h: number, m: number) => new Date(2026, 11, d, h, m).getTime();
  let time = at(4, 8, 0),
    saved: CalendarEvent[] = [],
    notices = 0;
  const options = {
    now: () => time,
    save: (data: CalendarEvent[]) => (saved = JSON.parse(JSON.stringify(data))),
    onReminder: () => notices++,
  };
  const s = createEvents(options);
  const [series] = s.command('upsert', {
    title: 'Daily',
    start: at(4, 8, 30),
    reminderMinutes: 10,
    recurrence: 'weekdays',
  });
  time = at(4, 8, 21);
  s.tick();
  s.tick();
  assert.equal(notices, 1);
  const friday = s.reminders()[0];
  time = at(5, 9, 0);
  s.tick();
  assert.equal(notices, 1);
  time = at(7, 8, 21);
  s.tick();
  assert.equal(notices, 2);
  assert.equal(s.reminders().length, 2);
  s.command('acknowledge', friday.id);
  assert.equal(s.reminders().length, 1);
  assert.equal(s.reminders()[0].start, at(7, 8, 30));
  const restored = createEvents({ ...options, load: () => saved });
  restored.tick();
  assert.equal(notices, 2);
  assert.equal(restored.reminders().length, 1);
  restored.command('remove', series.id);
  assert.equal(restored.command('list').length, 0);
  assert.equal(restored.reminders().length, 0);
  restored.command('undo');
  assert.equal(restored.command('list')[0].recurrence, 'weekdays');
});
test('crear una serie con fecha pasada empieza por la próxima repetición', () => {
  const at = (d: number, h: number, m: number) => new Date(2026, 11, d, h, m).getTime();
  let time = at(7, 12, 0);
  const s = createEvents({ now: () => time });
  s.command('upsert', {
    title: 'Daily',
    start: at(7, 8, 30),
    recurrence: 'weekdays',
    reminderMinutes: 10,
  });
  s.tick();
  assert.equal(s.reminders().length, 0);
  time = at(8, 8, 21);
  s.tick();
  assert.equal(s.reminders().length, 1);
  assert.equal(s.reminders()[0].start, at(8, 8, 30));
});
