import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHolidays, parseOfficial, parseReference, officialUrl } from '../src/holidays';
import type { HolidayYear } from '../src/types';

function item(date: string, name = 'Año Nuevo', type = 'inamovible') {
  return { item: { name, startDate: date, additionalProperty: { value: type } } };
}
const official = (rows: unknown[] = [item('2026-01-01')]) => ({
  mainEntity: { itemListElement: rows },
});
const reference = [
  {
    date: '2027-08-16',
    localName: 'San Martín',
    countryCode: 'AR',
    global: true,
    types: ['Public'],
  },
];
const response = (data: unknown, ok = true) => ({ ok, json: async () => data });

test('valida fechas locales, conserva traslados y distingue días turísticos de feriados', () => {
  const data = parseOfficial(
    official([
      item('2026-06-15', 'Güemes', 'trasladable'),
      item('2026-03-23', 'Turístico', 'turistico'),
      item('2026-06-15', 'Güemes', 'trasladable'),
      item('2026-04-02', 'Jueves Santo', 'no_laborable'),
      item('2026-11-10', 'Feriado regional', 'especial'),
      item('2027-01-01', 'Vista previa del año siguiente'),
    ]),
    2026,
  );
  assert.equal(data.length, 2);
  assert.equal(data[0].kind, 'non-working');
  assert.equal(data[1].date, '2026-06-15');
  assert.throws(() => parseOfficial(official([item('2026-02-30')]), 2026));
  assert.throws(() => parseOfficial(official([item('2027-01-01')]), 2026));
  assert.throws(() => parseOfficial(official([]), 2026));
  assert.throws(() => parseOfficial(official([item('2026-01-01', '', 'inamovible')]), 2026));
  assert.throws(() => parseOfficial(official([item('2026-01-01', 'Nombre', 'unknown')]), 2026));
});

test('el calendario de referencia conserva la fecha observada y excluye otros países y eventos locales', () => {
  assert.equal(parseReference(reference, 2027)[0].date, '2027-08-16');
  assert.throws(() => parseReference([{ ...reference[0], countryCode: 'US' }], 2027));
  assert.throws(() => parseReference([{ ...reference[0], global: false }], 2027));
});

test('descarga una vez, responde desde la copia y refresca al vencer 24 horas', async () => {
  let clock = 100000,
    calls = 0,
    saved: unknown;
  const updates: HolidayYear[] = [];
  const store = createHolidays({
    now: () => clock,
    fetcher: async () => {
      calls++;
      return response(official());
    },
    save: (data) => {
      saved = data;
    },
    onUpdate: (data) => updates.push(data),
  });
  assert.equal(store.get(2026).loading, true);
  assert.equal(store.get(2026).loading, true);
  const state = await store.update(2026);
  assert.equal(calls, 1);
  assert.equal(state.loading, false);
  assert.equal(state.source, 'Argentina.gob.ar');
  assert.equal(state.provisional, false);
  assert.equal(state.holidays.length, 1);
  assert.ok(saved);
  assert.equal(updates.length, 1);
  store.get(2026);
  assert.equal(calls, 1);
  clock += 86400001;
  store.get(2026);
  await store.update(2026);
  assert.equal(calls, 2);
  const restored = createHolidays({
    now: () => clock,
    load: () => saved,
    fetcher: async () => {
      throw Error('offline');
    },
  });
  assert.equal(restored.get(2026).holidays[0].date, '2026-01-01');
});

test('el año siguiente usa referencia y cambia automáticamente al calendario oficial cuando aparece', async () => {
  let published = false;
  const store = createHolidays({
    fetcher: async (url) =>
      url === officialUrl(2027)
        ? response(
            official([
              item('2027-08-16', 'San Martín', 'trasladable'),
              item('2027-07-08', 'Turístico', 'turistico'),
            ]),
            published,
          )
        : response(reference),
  });
  const first = await store.update(2027);
  assert.equal(first.source, 'Nager.Date');
  assert.equal(first.provisional, true);
  assert.equal(first.holidays.length, 1);
  published = true;
  const next = await store.update(2027);
  assert.equal(next.source, 'Argentina.gob.ar');
  assert.equal(next.provisional, false);
  assert.equal(next.holidays.length, 2);
});

test('un error no borra feriados oficiales guardados ni los reemplaza con datos menos completos', async () => {
  let online = true,
    clock = 1000,
    fallbackCalls = 0;
  const store = createHolidays({
    now: () => clock,
    fetcher: async (url) => {
      if (url !== officialUrl(2026)) fallbackCalls++;
      if (!online) throw Error('offline');
      return response(official());
    },
  });
  await store.update(2026);
  online = false;
  clock += 86400001;
  const state = await store.update(2026);
  assert.equal(state.holidays.length, 1);
  assert.equal(state.source, 'Argentina.gob.ar');
  assert.equal(state.stale, true);
  assert.ok(state.error);
  assert.equal(fallbackCalls, 0);
  assert.equal(store.get(2026).loading, false);
});

test('el año no disponible no se interpreta como un calendario vacío y se reintenta después', async () => {
  let calls = 0,
    clock = 1000;
  const store = createHolidays({
    now: () => clock,
    fetcher: async () => {
      calls++;
      throw Error('offline');
    },
  });
  const first = await store.update(2027);
  assert.ok(first.error);
  assert.equal(first.updatedAt, null);
  assert.equal(calls, 2);
  store.get(2027);
  assert.equal(calls, 2);
  clock += 300001;
  store.get(2027);
  await store.update(2027);
  assert.equal(calls, 4);
  assert.throws(() => store.get('2027'));
  assert.throws(() => store.get(2027.5));
  assert.throws(() => store.get(99999));
});

test('una copia corrupta se descarta por año y un error de guardado no pierde datos de la sesión', async () => {
  const store = createHolidays({
    load: () => ({
      version: 1,
      years: {
        2026: {
          updatedAt: 1,
          source: 'Argentina.gob.ar',
          holidays: [{ date: '2026-02-30', name: 'Mal', kind: 'holiday', detail: 'Inválido' }],
        },
      },
    }),
    save: () => {
      throw Error('disk');
    },
    fetcher: async () => response(official()),
  });
  const state = await store.update(2026);
  assert.equal(state.holidays.length, 1);
  assert.match(state.error!, /guardar/);
  state.holidays[0].name = 'Mutado';
  assert.equal(store.get(2026).holidays[0].name, 'Año Nuevo');
});
