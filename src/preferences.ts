import type { Preferences } from './types';
import { isRecord } from './validation';
interface PreferenceOptions {
  load?: () => unknown;
  save?: (preferences: Preferences) => void;
}

const defaults: Preferences = {
  orbito: true,
  skin: 'classic',
  timeFormat: '12h',
  monitorId: null,
  accent: 'album',
  position: 'center',
  compact: 'music',
  songNotices: true,
  rotationSeconds: 10,
};
const colors = {
  violet: '188,164,255',
  blue: '139,191,255',
  mint: '139,222,190',
  amber: '245,196,124',
} as const;
function createPreferences({ load = () => null, save = () => {} }: PreferenceOptions = {}) {
  let current = { ...defaults };
  function validate(value: unknown): value is Preferences {
    return (
      isRecord(value) &&
      typeof value.orbito === 'boolean' &&
      (value.skin === 'classic' ||
        value.skin === 'pixel' ||
        value.skin === 'terminal' ||
        value.skin === 'pocket' ||
        value.skin === 'synthwave') &&
      (value.timeFormat === '12h' || value.timeFormat === '24h') &&
      (value.monitorId === null ||
        (typeof value.monitorId === 'number' && Number.isSafeInteger(value.monitorId))) &&
      typeof value.accent === 'string' &&
      ['album', ...Object.keys(colors)].includes(value.accent) &&
      typeof value.position === 'string' &&
      ['left', 'center', 'right'].includes(value.position) &&
      typeof value.compact === 'string' &&
      ['music', 'weather', 'date', 'event', 'auto'].includes(value.compact) &&
      typeof value.songNotices === 'boolean' &&
      typeof value.rotationSeconds === 'number' &&
      [5, 10, 15, 30].includes(value.rotationSeconds)
    );
  }
  function clean(value: Preferences): Preferences {
    return {
      orbito: value.orbito,
      skin: value.skin,
      timeFormat: value.timeFormat,
      monitorId: value.monitorId,
      accent: value.accent,
      position: value.position,
      compact: value.compact,
      songNotices: value.songNotices,
      rotationSeconds: value.rotationSeconds,
    };
  }
  try {
    const raw = load();
    const loaded = { ...defaults, ...(isRecord(raw) ? raw : {}) };
    if (validate(loaded)) current = clean(loaded);
  } catch {}
  return {
    get: () => ({ ...current }),
    set: (patch: unknown) => {
      if (patch !== null && !isRecord(patch)) throw Error('Preferencias inválidas');
      const next = patch === null ? { ...defaults } : { ...current, ...patch };
      if (!validate(next)) throw Error('Preferencias inválidas');
      const result = clean(next);
      save(result);
      current = result;
      return { ...current };
    },
  };
}
function positionX(
  area: { x: number; width: number },
  width: number,
  position: Preferences['position'],
) {
  const free = Math.max(0, area.width - width);
  const margin = Math.min(position === 'right' ? 180 : 20, free);
  return Math.round(
    position === 'left'
      ? area.x + margin
      : position === 'right'
        ? area.x + area.width - width - margin
        : area.x + (area.width - width) / 2,
  );
}
function selectDisplay<T extends { id: number }>(
  displays: T[],
  primaryId: number,
  preferredId: number | null,
): T {
  const display =
    displays.find((item) => item.id === preferredId) ||
    displays.find((item) => item.id === primaryId) ||
    displays[0];
  if (!display) throw Error('No hay monitores disponibles');
  return display;
}
export { createPreferences, positionX, colors, selectDisplay };
