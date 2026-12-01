import type { JournalStored, JournalSave } from '../src/types';
import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { createJournal, validDay } from '../src/journal';
const scheduling = { setTimer: () => 1, clearTimer: () => {} };
const day = '2026-12-01';
test('varias notas del mismo día conservan título y texto separados', () => {
  let stored: JournalStored | undefined;
  const journal = createJournal({ ...scheduling, save: (data) => (stored = data), now: () => 100 });
  const a = journal.create(day).selectedId,
    b = journal.create(day).selectedId;
  journal.update(day, a, { title: 'Ideas', text: 'Primera' }, 1);
  journal.update(day, b, { title: 'Reunión', text: 'Segunda' }, 1);
  journal.flush();
  const restored = createJournal({ ...scheduling, load: () => stored });
  const notes = restored.get(day).notes;
  assert.equal(notes.length, 2);
  assert.equal(notes.find((n) => n.id === a)!.text, 'Primera');
  assert.equal(notes.find((n) => n.id === b)!.title, 'Reunión');
  assert.equal(restored.get(day).dates[0].count, 2);
});
test('migra las notas anteriores sin cambiar el texto ni inventar una hora', () => {
  const journal = createJournal({
    ...scheduling,
    load: () => ({ [day]: 'Texto anterior\nOtro tema' }),
  });
  const [note] = journal.get(day).notes;
  assert.equal(note.title, 'Nota del día');
  assert.equal(note.text, 'Texto anterior\nOtro tema');
  assert.equal(note.createdAt, null);
});
test('edición de varias notas antes de guardar y recuperación tras error', () => {
  let fails = true;
  const statuses: JournalSave[] = [];
  const journal = createJournal({
    ...scheduling,
    save: () => {
      if (fails) throw Error('disco');
    },
    onSaved: (r) => statuses.push(r),
  });
  const id = journal.create(day).selectedId;
  journal.update(day, id, { title: 'Título', text: 'No perder' }, 1);
  assert.throws(() => journal.flush());
  assert.equal(journal.get(day).notes[0].text, 'No perder');
  assert.equal(statuses[0].ok, false);
  fails = false;
  journal.flush();
  assert.equal(journal.get(day).notes[0].pending, false);
  assert.equal(statuses[1].ok, true);
  assert.throws(() => journal.update(day, id, { title: 'Viejo', text: 'Anterior' }, 1));
});
test('elimina solo la nota elegida y permite deshacer', () => {
  const journal = createJournal(scheduling);
  const a = journal.create(day).selectedId,
    b = journal.create(day).selectedId;
  journal.update(day, a, { title: 'A', text: 'Contenido' }, 1);
  journal.remove(day, a);
  assert.deepEqual(
    journal.get(day).notes.map((n) => n.id),
    [b],
  );
  const restored = journal.undo();
  assert.equal(restored.selectedId, a);
  assert.equal(restored.notes.find((n) => n.id === a)!.text, 'Contenido');
  journal.flush();
  assert.equal(journal.get(day).notes.length, 2);
});
test('fecha y longitud inválidas no modifican una nota', () => {
  assert.equal(validDay('2026-02-30'), false);
  const journal = createJournal(scheduling);
  assert.throws(() => journal.create('bad'));
  const id = journal.create(day).selectedId;
  assert.throws(() => journal.update(day, id, { title: 'Título', text: 'x'.repeat(10001) }, 1));
  assert.equal(journal.get(day).notes[0].text, '');
});
test('un archivo ilegible no puede sobrescribirse con una bitácora vacía', () => {
  const journal = createJournal({
    ...scheduling,
    load: () => {
      throw Error('JSON inválido');
    },
  });
  assert.throws(() => journal.get(day), /archivos no se modificaron/);
  assert.throws(() => journal.create(day));
});
