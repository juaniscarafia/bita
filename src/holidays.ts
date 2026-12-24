import { isRecord } from './validation';
import type { Holiday, HolidayYear } from './types';
import type { Fetcher } from './weather';

export const officialUrl = (year: number) =>
  `https://www.argentina.gob.ar/sites/default/files/holidays-${year}-es.json`;
export const referenceUrl = (year: number) =>
  `https://date.nager.at/api/v3/PublicHolidays/${year}/AR`;
const DAY = 86400000;
export function checkYear(year: unknown): asserts year is number {
  if (typeof year !== 'number' || !Number.isInteger(year) || year < 2000 || year > 2100)
    throw Error('El año debe estar entre 2000 y 2100.');
}
function dateInYear(value: unknown, year: number): value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !value.startsWith(year + '-')
  )
    return false;
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function nameOk(name: unknown): name is string {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 300;
}
function finish(holidays: Holiday[]): Holiday[] {
  if (!holidays.length) throw Error('El calendario todavía no tiene fechas disponibles.');
  return [...new Map(holidays.map((h) => [h.date + '|' + h.name + '|' + h.kind, h])).values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name),
  );
}
export function parseOfficial(value: unknown, year: number): Holiday[] {
  if (
    !isRecord(value) ||
    !isRecord(value.mainEntity) ||
    !Array.isArray(value.mainEntity.itemListElement) ||
    value.mainEntity.itemListElement.length > 300
  )
    throw Error('Calendario oficial inválido.');
  const holidays: Holiday[] = [];
  for (const row of value.mainEntity.itemListElement) {
    if (!isRecord(row) || !isRecord(row.item)) throw Error('Fecha oficial inválida.');
    const item = row.item;
    if (
      !dateInYear(item.startDate, Number(String(item.startDate).slice(0, 4))) ||
      !nameOk(item.name) ||
      !isRecord(item.additionalProperty)
    )
      throw Error('Fecha oficial inválida.');
    // The official file can include the following New Year's Day as a preview.
    if (!String(item.startDate).startsWith(year + '-')) continue;
    const type = item.additionalProperty.value;
    // The official feed also contains religious/limited-scope non-working days.
    // This view includes nationwide holidays and tourism non-working days only.
    if (type === 'no_laborable' || type === 'especial') continue;
    if (!['inamovible', 'trasladable', 'turistico'].includes(String(type)))
      throw Error('Tipo de feriado desconocido.');
    holidays.push({
      date: item.startDate,
      name: item.name.trim(),
      kind: type === 'turistico' ? 'non-working' : 'holiday',
      detail:
        type === 'turistico'
          ? 'Día no laborable con fines turísticos'
          : type === 'trasladable'
            ? 'Feriado nacional trasladable'
            : 'Feriado nacional inamovible',
    });
  }
  return finish(holidays);
}
export function parseReference(value: unknown, year: number): Holiday[] {
  if (!Array.isArray(value) || value.length > 300)
    throw Error('Calendario de referencia inválido.');
  const holidays: Holiday[] = [];
  for (const row of value) {
    if (
      !isRecord(row) ||
      !dateInYear(row.date, year) ||
      !nameOk(row.localName) ||
      row.countryCode !== 'AR' ||
      !Array.isArray(row.types)
    )
      throw Error('Fecha de referencia inválida.');
    if (row.global !== true || !row.types.includes('Public')) continue;
    holidays.push({
      date: row.date,
      name: row.localName.trim(),
      kind: 'holiday',
      detail: 'Feriado nacional · fecha de referencia',
    });
  }
  return finish(holidays);
}
interface Options {
  load?: () => unknown;
  save?: (data: unknown) => void;
  fetcher?: Fetcher;
  now?: () => number;
  onUpdate?: (state: HolidayYear) => void;
}
interface Entry {
  holidays: Holiday[];
  updatedAt: number;
  source: HolidayYear['source'];
}
export function createHolidays({
  load = () => null,
  save = () => {},
  fetcher = fetch,
  now = Date.now,
  onUpdate = () => {},
}: Options = {}) {
  const entries = new Map<number, Entry>(),
    pending = new Map<number, Promise<void>>(),
    retryAt = new Map<number, number>(),
    errors = new Map<number, string>();
  try {
    const raw = load();
    if (isRecord(raw) && raw.version === 1 && isRecord(raw.years))
      for (const [key, value] of Object.entries(raw.years)) {
        const year = Number(key);
        if (
          !Number.isInteger(year) ||
          year < 2000 ||
          year > 2100 ||
          !isRecord(value) ||
          !Array.isArray(value.holidays) ||
          !value.holidays.length ||
          value.holidays.length > 300 ||
          typeof value.updatedAt !== 'number' ||
          !Number.isFinite(value.updatedAt) ||
          value.updatedAt < 0 ||
          value.updatedAt > now() + DAY ||
          !['Argentina.gob.ar', 'Nager.Date'].includes(String(value.source))
        )
          continue;
        if (
          !value.holidays.every(
            (h) =>
              isRecord(h) &&
              dateInYear(h.date, year) &&
              nameOk(h.name) &&
              ['holiday', 'non-working'].includes(String(h.kind)) &&
              nameOk(h.detail),
          )
        )
          continue;
        entries.set(year, {
          holidays: finish(value.holidays as unknown as Holiday[]),
          updatedAt: value.updatedAt,
          source: value.source as Entry['source'],
        });
      }
  } catch {}
  function state(year: number): HolidayYear {
    const entry = entries.get(year);
    return {
      year,
      holidays: entry?.holidays.map((h) => ({ ...h })) || [],
      updatedAt: entry?.updatedAt || null,
      source: entry?.source || 'Argentina.gob.ar',
      provisional: entry?.source === 'Nager.Date',
      loading: pending.has(year),
      stale: !entry || now() - entry.updatedAt >= DAY,
      error: errors.get(year),
    };
  }
  async function json(url: string): Promise<unknown> {
    const response = await fetcher(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error('No se pudo consultar el calendario.');
    return response.json();
  }
  function refresh(year: number): Promise<void> {
    const existing = pending.get(year);
    if (existing) return existing;
    const task = (async () => {
      try {
        let holidays: Holiday[],
          source: Entry['source'] = 'Argentina.gob.ar';
        try {
          holidays = parseOfficial(await json(officialUrl(year)), year);
        } catch (error) {
          // Never replace an official saved calendar with a less complete fallback.
          if (entries.get(year)?.source === 'Argentina.gob.ar') throw error;
          holidays = parseReference(await json(referenceUrl(year)), year);
          source = 'Nager.Date';
        }
        entries.set(year, { holidays, updatedAt: now(), source });
        errors.delete(year);
        retryAt.delete(year);
        try {
          save({ version: 1, years: Object.fromEntries(entries) });
        } catch {
          errors.set(year, 'No se pudo guardar la copia local de feriados.');
        }
      } catch {
        errors.set(
          year,
          entries.has(year)
            ? 'Sin conexión con la fuente · mostrando la copia guardada.'
            : 'Feriados todavía no disponibles · se reintentará automáticamente.',
        );
        retryAt.set(year, now() + 300000);
      } finally {
        pending.delete(year);
        onUpdate(state(year));
      }
    })();
    pending.set(year, task);
    return task;
  }
  return {
    get(year: unknown, force = false): HolidayYear {
      checkYear(year);
      const entry = entries.get(year);
      if (
        force ||
        ((!entry || now() - entry.updatedAt >= DAY) && now() >= (retryAt.get(year) || 0))
      )
        void refresh(year);
      return state(year);
    },
    // Awaitable refresh is also used by validation and diagnostics.
    async update(year: number): Promise<HolidayYear> {
      checkYear(year);
      await refresh(year);
      return state(year);
    },
  };
}
