import type { CompactMode } from './types';

function createRotation(interval = 10000) {
  let current: CompactMode | null = null,
    lastTime: number | null = null,
    elapsed = 0,
    wasPaused = false;
  return {
    reset(nextInterval = interval) {
      interval = nextInterval;
      current = null;
      lastTime = null;
      elapsed = 0;
      wasPaused = false;
    },
    step(time: number, modes: CompactMode[], paused = false): CompactMode {
      if (!modes.length) modes = ['date'];
      if (current === null || !modes.includes(current)) {
        current = modes[0];
        elapsed = 0;
        lastTime = time;
      }
      if (lastTime === null || paused || wasPaused) {
        lastTime = time;
        elapsed = 0;
        wasPaused = paused;
        return current;
      }
      elapsed += Math.max(0, time - lastTime);
      lastTime = time;
      if (elapsed >= interval) {
        const steps = Math.floor(elapsed / interval);
        current = modes[(modes.indexOf(current) + steps) % modes.length];
        elapsed %= interval;
      }
      return current;
    },
  };
}

export { createRotation };
