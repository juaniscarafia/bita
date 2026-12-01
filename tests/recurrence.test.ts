import type { RecurrenceRule } from '../src/types';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { occurrencesBetween, nextOccurrence } from '../src/recurrence';
const at = (y: number, m: number, d: number, h = 8, min = 30) =>
  new Date(y, m - 1, d, h, min).getTime();
function event(recurrence: RecurrenceRule, start: number) {
  return { id: 'series', title: 'Daily', recurrence, start };
}
test('lunes a viernes excluye fin de semana, incluso si la serie comienza en domingo', () => {
  const e = event('weekdays', at(2026, 12, 4));
  const list = occurrencesBetween(e, at(2026, 12, 4, 0, 0), at(2026, 12, 8, 23, 59));
  assert.deepEqual(
    list.map((e) => new Date(e.start).getDate()),
    [4, 7, 8],
  );
  assert.equal(
    nextOccurrence(event('weekdays', at(2026, 12, 6)), at(2026, 12, 6))!.start,
    at(2026, 12, 7),
  );
});
test('mensual conserva el día 31 y omite meses sin ese número', () => {
  const list = occurrencesBetween(
    event('monthly', at(2026, 1, 31)),
    at(2026, 1, 1),
    at(2026, 5, 31, 23, 59),
  );
  assert.deepEqual(
    list.map((e) => new Date(e.start).getMonth() + 1),
    [1, 3, 5],
  );
  assert(list.every((e) => new Date(e.start).getDate() === 31));
});
test('semanal conserva el día de la semana y cruza el año', () => {
  const start = at(2026, 12, 29);
  const list = occurrencesBetween(event('weekly', start), start, at(2027, 1, 15));
  assert.deepEqual(
    list.map((e) => new Date(e.start).getDate()),
    [29, 5, 12],
  );
  assert(list.every((e) => new Date(e.start).getDay() === 2));
});
test('las repeticiones mantienen las 8:30 aunque cambie el horario de verano', () => {
  const list = occurrencesBetween(event('daily', at(2026, 3, 6)), at(2026, 3, 6), at(2026, 3, 10));
  assert.equal(list.length, 5);
  assert(
    list.every((e) => new Date(e.start).getHours() === 8 && new Date(e.start).getMinutes() === 30),
  );
  if (new Date(at(2026, 3, 7)).getTimezoneOffset() !== new Date(at(2026, 3, 8)).getTimezoneOffset())
    assert.equal((list[2].start - list[1].start) / 3600000, 23);
});
test('no genera anteriores al inicio y encuentra series que comienzan en el futuro', () => {
  const start = at(2030, 1, 1);
  assert.equal(nextOccurrence(event('daily', start), at(2026, 1, 1))!.start, start);
  assert.deepEqual(occurrencesBetween(event('weekly', start), at(2026, 1, 1), at(2026, 2, 1)), []);
});
