import type { RecurrenceRule, RecurrenceEvent } from './types';

const rules: RecurrenceRule[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
const labels: Record<RecurrenceRule, string> = {
  none: 'No repetir',
  daily: 'Todos los días',
  weekdays: 'Lunes a viernes',
  weekly: 'Cada semana',
  monthly: 'Cada mes',
};
function occurrencesBetween<T extends RecurrenceEvent>(
  event: T,
  from: number,
  to: number,
  limit = 2000,
): Array<T & { seriesStart: number }> {
  const result: Array<T & { seriesStart: number }> = [],
    rule = event.recurrence || 'none',
    anchor = new Date(event.start);
  if (
    !Number.isFinite(event.start) ||
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    to < from ||
    !rules.includes(rule)
  )
    return result;
  const add = (time: number) => {
    if (time >= event.start && time >= from && time <= to && result.length < limit)
      result.push({ ...event, start: time, seriesStart: event.start });
  };
  if (rule === 'none') {
    if (event.allDay && typeof event.end === 'number' && event.end > event.start) {
      if (event.start <= to && event.end > from && limit > 0)
        result.push({ ...event, seriesStart: event.start });
    } else add(event.start);
    return result;
  }
  const low = new Date(Math.max(from, event.start)),
    end = new Date(to),
    h = anchor.getHours(),
    m = anchor.getMinutes(),
    s = anchor.getSeconds(),
    ms = anchor.getMilliseconds();
  if (rule === 'monthly') {
    let month = low.getFullYear() * 12 + low.getMonth();
    const last = end.getFullYear() * 12 + end.getMonth();
    for (; month <= last && result.length < limit; month++) {
      const year = Math.floor(month / 12),
        index = month % 12,
        date = new Date(year, index, anchor.getDate(), h, m, s, ms);
      if (date.getMonth() === index) add(date.getTime());
    }
    return result;
  }
  const date = new Date(low.getFullYear(), low.getMonth(), low.getDate(), h, m, s, ms);
  if (date.getTime() < Math.max(from, event.start)) date.setDate(date.getDate() + 1);
  if (rule === 'weekly') date.setDate(date.getDate() + ((anchor.getDay() - date.getDay() + 7) % 7));
  for (; date.getTime() <= to && result.length < limit;) {
    if (rule !== 'weekdays' || (date.getDay() !== 0 && date.getDay() !== 6)) add(date.getTime());
    date.setDate(date.getDate() + (rule === 'weekly' ? 7 : 1));
    date.setHours(h, m, s, ms);
  }
  return result;
}
function nextOccurrence<T extends RecurrenceEvent>(
  event: T,
  from: number,
): (T & { seriesStart: number }) | null {
  const base = new Date(Math.max(from, event.start));
  return (
    occurrencesBetween(
      event,
      from,
      new Date(base.getFullYear() + 2, base.getMonth(), base.getDate() + 1).getTime(),
      1,
    )[0] || null
  );
}

export { rules, labels, occurrencesBetween, nextOccurrence };
