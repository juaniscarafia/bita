import type { FocusMode, FocusAction, FocusStoredState, FocusState } from './types';
import { isRecord } from './validation';
interface TimerOptions {
  load?: () => unknown;
  save?: (state: FocusStoredState) => void;
  now?: () => number;
  onComplete?: (mode: FocusMode) => void;
}
function validMode(mode: unknown): mode is FocusMode {
  return typeof mode === 'string' && ['focus', 'short', 'long'].includes(mode);
}

const durations: Record<FocusMode, number> = { focus: 1500, short: 300, long: 900 };
function createTimer({
  load = () => null,
  save = () => {},
  now = Date.now,
  onComplete = () => {},
}: TimerOptions = {}) {
  let state: FocusStoredState = { mode: 'focus', remaining: 1500, endsAt: null };
  try {
    const s = load();
    if (
      isRecord(s) &&
      validMode(s.mode) &&
      typeof s.remaining === 'number' &&
      Number.isFinite(s.remaining) &&
      s.remaining >= 0 &&
      s.remaining <= durations[s.mode] &&
      (s.endsAt === null || (typeof s.endsAt === 'number' && Number.isFinite(s.endsAt)))
    )
      state = { mode: s.mode, remaining: s.remaining, endsAt: s.endsAt as number | null };
  } catch {}
  function get(): FocusState {
    if (state.endsAt !== null && state.endsAt <= now()) {
      state = { ...state, remaining: 0, endsAt: null };
      save(state);
      onComplete(state.mode);
    }
    const remaining =
      state.endsAt === null ? state.remaining : Math.max(0, (state.endsAt - now()) / 1000);
    return {
      mode: state.mode,
      remaining: Math.ceil(remaining),
      duration: durations[state.mode],
      running: state.endsAt !== null,
    };
  }
  function command(action: unknown): FocusState {
    get();
    if (validMode(action)) state = { mode: action, remaining: durations[action], endsAt: null };
    else if (action === 'reset')
      state = { mode: state.mode, remaining: durations[state.mode], endsAt: null };
    else if (action === 'toggle') {
      if (state.endsAt !== null)
        state = { ...state, remaining: Math.max(0, (state.endsAt - now()) / 1000), endsAt: null };
      else {
        const remaining = state.remaining > 0 ? state.remaining : durations[state.mode];
        state = { ...state, remaining, endsAt: now() + remaining * 1000 };
      }
    } else if (action !== 'get') throw Error('Acción inválida');
    if (action !== 'get') save(state);
    return get();
  }
  return { get, command };
}
export { createTimer };
