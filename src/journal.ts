import type { JournalNote, JournalStored, JournalState, NoteContent, JournalSave } from './types';
import { isRecord } from './validation';
type TimerHandle = ReturnType<typeof setTimeout> | number | undefined;
interface JournalOptions {
  load?: () => unknown;
  save?: (state: JournalStored) => void;
  onSaved?: (result: JournalSave) => void;
  setTimer?: (callback: () => void, delay: number) => TimerHandle;
  clearTimer?: (timer: TimerHandle) => void;
  now?: () => number;
}
type DirtyNote = Omit<JournalSave, 'ok'>;
import { randomUUID } from 'node:crypto';
function validDay(day: unknown): day is string {
  return (
    typeof day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day + 'T00:00:00Z')) &&
    new Date(day + 'T00:00:00Z').toISOString().slice(0, 10) === day
  );
}
function createJournal({
  load = () => ({}),
  save = () => {},
  onSaved = () => {},
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  now = Date.now,
}: JournalOptions = {}) {
  const days: Record<string, JournalNote[]> = Object.create(null),
    dirty = new Map<string, DirtyNote>(),
    versions = new Map<string, number>();
  let timer: TimerHandle,
    removed: { day: string; note: JournalNote; index: number } | null = null,
    loadError = false;
  try {
    const data = load() || {};
    if (!isRecord(data)) throw Error('Formato de bitácora inválido');
    if (data.version !== undefined && data.version !== 2)
      throw Error('Formato de bitácora no reconocido');
    if (data.version === 2) {
      const ids = new Set();
      for (const [day, entries] of Object.entries(isRecord(data.days) ? data.days : {})) {
        if (!validDay(day) || !Array.isArray(entries)) continue;
        days[day] = entries
          .filter((note: unknown): note is JournalNote => {
            const valid =
              isRecord(note) &&
              typeof note.id === 'string' &&
              !ids.has(note.id) &&
              typeof note.title === 'string' &&
              note.title.length <= 120 &&
              typeof note.text === 'string' &&
              note.text.length <= 10000 &&
              (note.createdAt === null || Number.isFinite(note.createdAt));
            if (valid) ids.add(note.id);
            return valid;
          })
          .map((note) => ({
            id: note.id,
            title: note.title,
            text: note.text,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
          }));
      }
    } else {
      for (const [day, text] of Object.entries(data))
        if (validDay(day) && typeof text === 'string' && text.length <= 10000 && text.trim())
          days[day] = [
            { id: 'legacy-' + day, title: 'Nota del día', text, createdAt: null, updatedAt: null },
          ];
    }
  } catch {
    loadError = true;
  }
  function check(day: unknown): asserts day is string {
    if (loadError) throw Error('No se pudo leer la bitácora. Tus archivos no se modificaron.');
    if (!validDay(day)) throw Error('Fecha inválida');
  }
  function dates() {
    return Object.keys(days)
      .filter((day) => days[day].length)
      .sort()
      .reverse()
      .map((day) => ({ day, count: days[day].length }));
  }
  function get(day: string): JournalState {
    check(day);
    return {
      notes: (days[day] || []).map((note) => ({
        ...note,
        revision: versions.get(note.id) || 0,
        pending: dirty.has(note.id),
      })),
      dates: dates(),
      canUndo: !!removed,
    };
  }
  function flush() {
    clearTimer(timer);
    if (!dirty.size) return;
    const snapshot = [...dirty.values()],
      payload: JournalStored = {
        version: 2,
        days: Object.fromEntries(
          Object.entries(days)
            .filter(([, notes]) => notes.length)
            .map(([day, notes]) => [day, notes.map((note) => ({ ...note }))]),
        ),
      };
    try {
      save(payload);
    } catch (error) {
      for (const entry of snapshot) onSaved({ ...entry, ok: false });
      throw error;
    }
    dirty.clear();
    for (const entry of snapshot) onSaved({ ...entry, ok: true });
  }
  function schedule(entry: DirtyNote) {
    dirty.set(entry.id || 'removed-' + entry.day, entry);
    clearTimer(timer);
    timer = setTimer(() => {
      try {
        flush();
      } catch {}
    }, 500);
  }
  function create(day: string): JournalState & { selectedId: string } {
    check(day);
    if ((days[day]?.length || 0) >= 100) throw Error('Podés guardar hasta 100 notas por día.');
    if (!days[day]?.length && dates().length >= 1000)
      throw Error('Alcanzaste el límite de días guardados.');
    const note = { id: randomUUID(), title: '', text: '', createdAt: now(), updatedAt: now() };
    (days[day] ??= []).unshift(note);
    schedule({ day, id: note.id, revision: 0 });
    return { ...get(day), selectedId: note.id };
  }
  function update(day: string, id: string, data: unknown, revision: number) {
    check(day);
    const note = days[day]?.find((note) => note.id === id);
    if (
      !note ||
      !isRecord(data) ||
      typeof data.title !== 'string' ||
      data.title.length > 120 ||
      typeof data.text !== 'string' ||
      data.text.length > 10000 ||
      !Number.isSafeInteger(revision) ||
      revision <= (versions.get(id) || 0)
    )
      throw Error('Nota inválida o versión anterior.');
    note.title = data.title;
    note.text = data.text;
    note.updatedAt = now();
    versions.set(id, revision);
    schedule({ day, id, revision });
  }
  function remove(day: string, id: string): JournalState {
    check(day);
    const index = days[day]?.findIndex((note) => note.id === id) ?? -1;
    if (index < 0) throw Error('No encontramos esa nota.');
    removed = { day, note: { ...days[day][index] }, index };
    days[day].splice(index, 1);
    dirty.delete(id);
    schedule({ day, id: null, revision: 0 });
    return get(day);
  }
  function undo(): JournalState & { selectedId: string; day: string } {
    if (!removed) throw Error('No hay una nota para recuperar.');
    const { day, note, index } = removed;
    if ((days[day]?.length || 0) >= 100) throw Error('El día ya tiene 100 notas.');
    (days[day] ??= []).splice(index, 0, note);
    schedule({ day, id: note.id, revision: versions.get(note.id) || 0 });
    removed = null;
    return { ...get(day), day, selectedId: note.id };
  }
  return { get, create, update, remove, undo, flush };
}
export { createJournal, validDay };
