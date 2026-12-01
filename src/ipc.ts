import { ipcMain } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent, WebContents } from 'electron';
import type { RequestMap, SendMap, EventMap } from './types';
export function handle<K extends keyof RequestMap>(
  channel: K,
  callback: (
    event: IpcMainInvokeEvent,
    ...args: RequestMap[K]['args']
  ) => RequestMap[K]['result'] | Promise<RequestMap[K]['result']>,
): void {
  ipcMain.handle(channel, (event, ...args: unknown[]) =>
    callback(event, ...(args as RequestMap[K]['args'])),
  );
}
export function onMessage<K extends keyof SendMap>(
  channel: K,
  callback: (event: IpcMainEvent, ...args: SendMap[K]) => void,
): void {
  ipcMain.on(channel, (event, ...args: unknown[]) => callback(event, ...(args as SendMap[K])));
}
export function sendTo<K extends keyof EventMap>(
  target: WebContents,
  channel: K,
  ...args: EventMap[K] extends void ? [] : [payload: EventMap[K]]
): void {
  target.send(channel, ...args);
}
