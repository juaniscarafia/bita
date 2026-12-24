import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type { IpcRendererEvent } from 'electron';
import type {
  RequestMap,
  SendMap,
  EventMap,
  DesktopApi,
  JournalApi,
  CalendarApi,
  PreferencesApi,
  FocusApi,
} from './types';
function invoke<K extends keyof RequestMap>(
  channel: K,
  ...args: RequestMap[K]['args']
): Promise<RequestMap[K]['result']> {
  return ipcRenderer.invoke(channel, ...args);
}
function send<K extends keyof SendMap>(channel: K, ...args: SendMap[K]): void {
  ipcRenderer.send(channel, ...args);
}
function listen<K extends keyof EventMap>(
  channel: K,
  callback: (payload: EventMap[K]) => void,
): () => void {
  const listener = (_event: IpcRendererEvent, payload: EventMap[K]): void => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}
contextBridge.exposeInMainWorld('bitaMeter', {
  subscribe: (callback: (level: EventMap['audio-level']) => void) =>
    listen('audio-level', callback),
});
contextBridge.exposeInMainWorld('bitaAudio', {
  adjust: (delta: number) => invoke('volume', delta),
});
const journal: JournalApi = {
  get: (day) => invoke('journal-get', day),
  create: (day) => invoke('journal-create', day),
  remove: (day, id) => invoke('journal-remove', day, id),
  undo: () => invoke('journal-undo'),
  update: (day, id, data, revision) => send('journal-update', day, id, data, revision),
  subscribe: (callback) => listen('journal-saved', callback),
};
const calendar: CalendarApi = {
  holidays: (year, force) => invoke('calendar-holidays', year, force),
  onHolidays: (callback) => listen('holidays-updated', callback),
  command: (action, data) => invoke('calendar-events', action, data),
  onReminders: (callback) => listen('calendar-reminders', callback),
  onOpen: (callback) => listen('calendar-open', callback),
};
const preferences: PreferencesApi = {
  displays: () => invoke('displays'),
  onDisplays: (callback) => listen('displays-changed', callback),
  get: () => invoke('preferences'),
  set: (patch) => invoke('preferences', patch),
  onOpen: (callback) => listen('preferences-open', callback),
};
const focus: FocusApi = {
  command: (action) => invoke('focus-timer', action),
  subscribe: (callback) => listen('focus-state', callback),
  onOpen: (callback) => listen('focus-open', callback),
};
const desktop: DesktopApi = {
  expand: (value) => send('expand', value),
  resize: (height) => send('resize', height),
  quit: () => send('quit'),
  options: () => send('options'),
  media: (action) => invoke('media', action),
  seek: (options) => invoke('spotify-seek', options),
  spotify: () => invoke('spotify-state'),
  weather: (city) => invoke('weather', city),
  onOpen: (callback) => listen('open-island', callback),
  onCollapse: (callback) => listen('collapse', callback),
};
contextBridge.exposeInMainWorld('bitaJournal', journal);
contextBridge.exposeInMainWorld('bitaCalendar', calendar);
contextBridge.exposeInMainWorld('bitaPreferences', preferences);
contextBridge.exposeInMainWorld('bitaFocus', focus);
contextBridge.exposeInMainWorld('isla', desktop);

const files: import('./types').FilesApi = {
  copy: (files) =>
    invoke(
      'files-copy',
      files.map((file) => webUtils.getPathForFile(file)),
    ),
  pick: () => invoke('files-pick'),
  open: () => invoke('files-open'),
  destination: () => invoke('files-destination'),
  onProgress: (callback) => listen('files-progress', callback),
};
contextBridge.exposeInMainWorld('bitaFiles', files);
