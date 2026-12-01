import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import * as readline from 'node:readline';
import * as path from 'node:path';
import type { SpotifyState, MediaAction, SeekOptions } from './types';
import { isRecord } from './validation';
type BridgeAction = 'state' | MediaAction | 'seek' | 'volume';
interface PendingRequest {
  timer: ReturnType<typeof setTimeout>;
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}
let child: ChildProcessWithoutNullStreams | null = null,
  sequence = 0;
const pending = new Map<number, PendingRequest>();
function start(): void {
  const current = spawn(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      path.join(__dirname, 'spotify.ps1'),
    ],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] },
  );
  child = current;
  function failed(): void {
    if (child !== current) return;
    child = null;
    for (const [id, request] of pending) {
      clearTimeout(request.timer);
      request.reject(Error('No se pudo conectar con Spotify'));
      pending.delete(id);
    }
  }
  current.on('error', failed);
  current.on('exit', failed);
  current.stdin.on('error', () => {});
  current.stderr.on('data', () => {});
  readline.createInterface({ input: current.stdout }).on('line', (line) => {
    try {
      const message: unknown = JSON.parse(line);
      if (!isRecord(message) || typeof message.id !== 'number') return;
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (typeof message.error === 'string') request.reject(Error(message.error));
      else request.resolve(message.result);
    } catch {}
  });
}
export function request(action: 'state'): Promise<SpotifyState>;
export function request(action: MediaAction): Promise<{ ok: boolean }>;
export function request(action: 'seek', options: SeekOptions): Promise<{ ok: boolean }>;
export function request(action: 'volume', options: { delta: number }): Promise<{ level: number }>;
export function request(
  action: BridgeAction,
  options: Partial<SeekOptions & { delta: number }> = {},
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (!['state', 'play', 'next', 'previous', 'seek', 'volume'].includes(action))
      return reject(Error('Acción inválida'));
    if (
      action === 'volume' &&
      (typeof options.delta !== 'number' ||
        !Number.isInteger(options.delta) ||
        Math.abs(options.delta) > 20)
    )
      return reject(Error('Cambio de volumen inválido'));
    if (
      action === 'seek' &&
      (typeof options.position !== 'number' ||
        !Number.isFinite(options.position) ||
        options.position < 0 ||
        options.position > 604800 ||
        typeof options.title !== 'string' ||
        typeof options.artist !== 'string')
    )
      return reject(Error('Posición inválida'));
    if (!child) start();
    const current = child;
    if (!current) return reject(Error('No se pudo iniciar Spotify'));
    const id = ++sequence;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(Error('Spotify no respondió'));
      current.kill();
    }, 15000);
    pending.set(id, { resolve, reject, timer });
    current.stdin.write(JSON.stringify({ ...options, id, action }) + '\n');
  });
}
export function stop(): void {
  child?.kill();
}
