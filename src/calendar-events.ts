import type { CalendarEvent } from './types';
import { isRecord } from './validation';
interface EventOptions {
  load?: () => unknown;
  save?: (events: CalendarEvent[]) => void;
  now?: () => number;
  onReminder?: (event: CalendarEvent) => void;
}
import { randomUUID } from 'node:crypto';
import { rules, nextOccurrence, occurrencesBetween } from './recurrence';
const reminders = [-1, 0, 5, 10, 15, 30];
function dayBoundary(time: number) {
  const date = new Date(time);
  return (
    Number.isFinite(time) &&
    time === new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  );
}
function validRange(value: Record<string, unknown>) {
  if (value.end === undefined) return value.allDay === undefined || value.allDay === false;
  return (
    value.allDay === true &&
    typeof value.start === 'number' &&
    typeof value.end === 'number' &&
    value.end > value.start &&
    Number.isFinite(new Date(value.end).getTime()) &&
    dayBoundary(value.start) &&
    dayBoundary(value.end) &&
    (!value.recurrence || value.recurrence === 'none')
  );
}
function createEvents({
  load = () => [],
  save = () => {},
  now = Date.now,
  onReminder = () => {},
}: EventOptions = {}) {
  let events: CalendarEvent[] = [],
    removed: CalendarEvent | null = null;
  function valid(e: unknown): e is CalendarEvent {
    return (
      isRecord(e) &&
      typeof e.id === 'string' &&
      typeof e.title === 'string' &&
      e.title.trim().length > 0 &&
      e.title.length <= 120 &&
      Number.isFinite(e.start) &&
      Number.isFinite(new Date(e.start as number).getTime()) &&
      validRange(e) &&
      typeof e.reminderMinutes === 'number' &&
      reminders.includes(e.reminderMinutes)
    );
  }
  try {
    const data = load();
    if (Array.isArray(data))
      events = data
        .filter(valid)
        .slice(0, 500)
        .map((event) => ({
          ...event,
          recurrence:
            event.recurrence && rules.includes(event.recurrence) ? event.recurrence : 'none',
          pendingStarts: Array.isArray(event.pendingStarts)
            ? event.pendingStarts.filter(Number.isFinite)
            : [],
        }));
  } catch {}
  function list() {
    return events
      .map((e) => ({ ...e, pendingStarts: e.pendingStarts ? [...e.pendingStarts] : [] }))
      .sort((a, b) => a.start - b.start);
  }
  function reminderInstance(event: CalendarEvent, start: number): CalendarEvent {
    return {
      ...event,
      id: event.id + '@' + start,
      seriesId: event.id,
      start,
      seriesStart: event.start,
      reminderPending: true,
    };
  }
  function pendingReminders() {
    return events
      .flatMap((event) =>
        event.recurrence && event.recurrence !== 'none'
          ? (event.pendingStarts || []).map((start) => reminderInstance(event, start))
          : event.reminderPending
            ? [{ ...event }]
            : [],
      )
      .sort((a, b) => a.start - b.start);
  }
  function commit(next: CalendarEvent[]) {
    save(next);
    events = next;
    return list();
  }
  function command(action: unknown, data?: unknown) {
    if (action === 'list') return list();
    if (action === 'upsert') {
      if (!isRecord(data)) throw Error('Evento inválido');
      const previous = events.find((e) => e.id === data?.id);
      const event = {
        id: previous?.id || randomUUID(),
        title: typeof data?.title === 'string' ? data.title.trim() : '',
        start: data?.start,
        ...(data.end !== undefined ? { end: data.end } : {}),
        ...(data.allDay !== undefined ? { allDay: data.allDay } : {}),
        reminderMinutes: data?.reminderMinutes,
        recurrence: data?.recurrence ?? 'none',
      };
      if (!validRange(event))
        throw Error(
          'Revisá el rango: la fecha Hasta debe ser igual o posterior a Desde. Los eventos de todo el día no admiten repetición.',
        );
      if (!valid(event)) throw Error('Completá el título, la fecha y la hora.');
      if (!rules.includes(event.recurrence)) throw Error('Elegí una repetición válida.');
      if (
        event.start <= now() &&
        event.recurrence === 'none' &&
        !(event.allDay && typeof event.end === 'number' && event.end > now()) &&
        !(previous && event.start === previous.start)
      )
        throw Error('Elegí una fecha y hora futuras.');
      if (!previous && events.length >= 500) throw Error('Alcanzaste el límite de 500 eventos.');
      const same =
        previous &&
        previous.start === event.start &&
        !!previous.allDay === !!event.allDay &&
        previous.reminderMinutes === event.reminderMinutes &&
        (previous.recurrence || 'none') === event.recurrence;
      event.notified = same ? previous.notified === true : false;
      event.reminderPending = same ? previous.reminderPending === true : false;
      if (event.recurrence !== 'none') {
        const next = nextOccurrence(event, now());
        if (!next) throw Error('No encontramos una próxima repetición.');
        event.reminderAfter =
          same && Number.isFinite(previous.reminderAfter)
            ? previous.reminderAfter
            : Math.min(now(), next.start - event.reminderMinutes * 60000 - 1);
        event.lastNotifiedStart = same ? previous.lastNotifiedStart : null;
        event.pendingStarts = same ? [...(previous.pendingStarts || [])] : [];
      }
      return commit([...events.filter((e) => e.id !== event.id), event]);
    }
    if (action === 'remove') {
      const target = events.find((e) => e.id === data);
      const result = commit(events.filter((e) => e.id !== data));
      removed = target || null;
      return result;
    }
    if (action === 'undo') {
      if (!removed) return list();
      const result = commit([...events, removed]);
      removed = null;
      return result;
    }
    if (action === 'acknowledge')
      return commit(
        events.map((event) => {
          if (event.id === data) return { ...event, reminderPending: false };
          if (typeof data === 'string' && data.startsWith(event.id + '@')) {
            const start = Number(data.slice(event.id.length + 1));
            return {
              ...event,
              pendingStarts: (event.pendingStarts || []).filter((time) => time !== start),
            };
          }
          return event;
        }),
      );
    throw Error('Acción de calendario inválida');
  }
  function tick() {
    const time = now(),
      notices: CalendarEvent[] = [];
    let changed = false;
    const next = events.map((event) => {
      if (event.reminderMinutes === -1) return event;
      if (!event.recurrence || event.recurrence === 'none') {
        if (event.notified || time < event.start - event.reminderMinutes * 60000) return event;
        changed = true;
        if (event.start >= time - 5 * 60000) notices.push(event);
        return { ...event, notified: true, reminderPending: true };
      }
      const offset = event.reminderMinutes * 60000,
        last =
          typeof event.lastNotifiedStart === 'number' && Number.isFinite(event.lastNotifiedStart)
            ? event.lastNotifiedStart - offset
            : (event.reminderAfter ?? time);
      const starts = occurrencesBetween(
        event,
        Math.max(last + offset + 1, time - 31 * 86400000),
        time + offset,
        100,
      ).map((item) => item.start);
      if (!starts.length) return event;
      changed = true;
      starts
        .filter((start) => start >= time - 5 * 60000)
        .forEach((start) => notices.push(reminderInstance(event, start)));
      return {
        ...event,
        lastNotifiedStart: starts.at(-1),
        pendingStarts: [...new Set([...(event.pendingStarts || []), ...starts])],
      };
    });
    if (changed) {
      commit(next);
      notices.forEach(onReminder);
    }
  }
  return { command, tick, reminders: pendingReminders };
}
export { createEvents };
