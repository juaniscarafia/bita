import type { ChildProcess } from 'node:child_process';
import type { AudioLevel } from './types';
import { spawn } from 'node:child_process';
import * as readline from 'node:readline';
import * as path from 'node:path';
function createAudioMeter(onLevel: (sample: AudioLevel) => void) {
  let child: ChildProcess | null = null,
    running = false,
    retry: ReturnType<typeof setTimeout> | undefined = undefined;
  function launch() {
    if (!running || child) return;
    const proc = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        path.join(__dirname, 'audio-meter.ps1'),
      ],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    child = proc;
    function failed() {
      if (child !== proc) return;
      child = null;
      onLevel({ level: 0, available: false });
      if (running && !retry)
        retry = setTimeout(() => {
          retry = undefined;
          launch();
        }, 5000);
    }
    proc.on('error', failed);
    proc.on('exit', failed);
    proc.stderr.on('data', () => {});
    readline.createInterface({ input: proc.stdout }).on('line', (line) => {
      if (!running || child !== proc) return;
      const value = Number(line);
      if (Number.isFinite(value))
        onLevel({ level: Math.max(0, Math.min(1, value)), available: value >= 0 });
    });
  }
  return {
    start() {
      running = true;
      launch();
    },
    stop() {
      running = false;
      clearTimeout(retry);
      retry = undefined;
      const previous = child;
      child = null;
      previous?.kill();
      onLevel({ level: 0, available: false });
    },
  };
}
export { createAudioMeter };
