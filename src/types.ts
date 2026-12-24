export type RecurrenceRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';
export interface RecurrenceEvent {
  id: string;
  title: string;
  start: number;
  /** Exclusive end for all-day events. The date picker presents the last included day. */
  end?: number;
  allDay?: boolean;
  recurrence?: RecurrenceRule;
  seriesStart?: number;
}
export interface CalendarEvent extends RecurrenceEvent {
  reminderMinutes: number;
  notified?: boolean;
  reminderPending?: boolean;
  pendingStarts?: number[];
  reminderAfter?: number;
  lastNotifiedStart?: number | null;
  seriesId?: string;
}
export interface CalendarInput {
  id?: string | null;
  title: string;
  start: number;
  end?: number;
  allDay?: boolean;
  reminderMinutes: number;
  recurrence?: RecurrenceRule;
}
export type CalendarAction = 'list' | 'upsert' | 'remove' | 'undo' | 'acknowledge';
export interface Preferences {
  orbito: boolean;
  skin: 'classic' | 'pixel' | 'terminal' | 'pocket' | 'synthwave';
  timeFormat: '12h' | '24h';
  monitorId: number | null;
  accent: 'album' | 'violet' | 'blue' | 'mint' | 'amber';
  position: 'left' | 'center' | 'right';
  compact: 'music' | 'weather' | 'date' | 'event' | 'auto';
  songNotices: boolean;
  rotationSeconds: 5 | 10 | 15 | 30;
}
export type CompactMode = Exclude<Preferences['compact'], 'auto'>;
export type FocusMode = 'focus' | 'short' | 'long';
export type FocusAction = FocusMode | 'reset' | 'toggle' | 'get';
export interface FocusStoredState {
  mode: FocusMode;
  remaining: number;
  endsAt: number | null;
}
export interface FocusState {
  mode: FocusMode;
  remaining: number;
  duration: number;
  running: boolean;
}
export interface NoteContent {
  title: string;
  text: string;
}
export interface JournalNote extends NoteContent {
  id: string;
  createdAt: number | null;
  updatedAt: number | null;
}
export interface JournalEntry extends JournalNote {
  revision: number;
  pending: boolean;
}
export interface JournalStored {
  version: 2;
  days: Record<string, JournalNote[]>;
}
export interface JournalState {
  notes: JournalEntry[];
  dates: Array<{ day: string; count: number }>;
  canUndo: boolean;
  selectedId?: string;
  day?: string;
}
export interface JournalSave {
  day: string;
  id: string | null;
  revision: number;
  ok: boolean;
}
export type WeatherCondition =
  'sun' | 'partly-cloudy' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm' | 'unknown';
export interface WeatherData {
  location: string;
  temperature: number;
  condition: WeatherCondition;
  description: string;
  provider: string;
  updatedAt: number;
}
export interface SpotifyState {
  available: boolean;
  title?: string;
  artist?: string;
  playing?: boolean;
  cover?: string | null;
  duration?: number;
  position?: number;
  rate?: number;
  sampledAt?: number;
  canSeek?: boolean;
  error?: boolean;
}
export type MediaAction = 'play' | 'next' | 'previous';
export interface SeekOptions {
  position: number;
  title: string;
  artist: string;
}
export interface AudioLevel {
  level: number;
  available: boolean;
}
export type Result<T> = T | { error: string };
export interface RequestMap {
  'calendar-holidays': { args: [year: number, force?: boolean]; result: Result<HolidayYear> };
  'files-copy': { args: [paths: string[]]; result: Result<TransferResult[]> };
  'files-pick': { args: []; result: Result<TransferResult[]> };
  'files-open': { args: []; result: string };
  'files-destination': { args: []; result: string };
  displays: { args: []; result: DisplayOption[] };
  'spotify-state': { args: []; result: SpotifyState };
  media: { args: [action: MediaAction]; result: boolean };
  'spotify-seek': { args: [options: SeekOptions]; result: boolean };
  volume: { args: [delta: number]; result: number | null };
  weather: { args: [city: string | null]; result: Result<WeatherData> };
  preferences: {
    args: [patch?: Partial<Preferences> | null];
    result: Result<{ preferences: Preferences }>;
  };
  'focus-timer': { args: [action: FocusAction]; result: FocusState };
  'calendar-events': {
    args: [action: CalendarAction, data?: CalendarInput | string];
    result: Result<{ events: CalendarEvent[]; reminders: CalendarEvent[] }>;
  };
  'journal-get': { args: [day: string]; result: Result<JournalState> };
  'journal-create': { args: [day: string]; result: Result<JournalState> };
  'journal-remove': { args: [day: string, id: string]; result: Result<JournalState> };
  'journal-undo': { args: []; result: Result<JournalState> };
}
export interface SendMap {
  expand: [value: boolean];
  resize: [height: number];
  quit: [];
  options: [];
  'journal-update': [day: string, id: string, data: NoteContent, revision: number];
}
export interface EventMap {
  'holidays-updated': HolidayYear;
  'files-progress': TransferProgress;
  'displays-changed': DisplayOption[];
  'audio-level': AudioLevel;
  'journal-saved': JournalSave;
  'preferences-open': void;
  'calendar-reminders': CalendarEvent[];
  'calendar-open': number;
  'focus-state': FocusState;
  'focus-open': void;
  'open-island': void;
  collapse: void;
}
export type Unsubscribe = () => void;
export interface DesktopApi {
  expand(value: boolean): void;
  resize(height: number): void;
  quit(): void;
  options(): void;
  media(action: MediaAction): Promise<boolean>;
  seek(options: SeekOptions): Promise<boolean>;
  spotify(): Promise<SpotifyState>;
  weather(city: string | null): Promise<Result<WeatherData>>;
  onOpen(callback: () => void): Unsubscribe;
  onCollapse(callback: () => void): Unsubscribe;
}
export interface JournalApi {
  get(day: string): Promise<Result<JournalState>>;
  create(day: string): Promise<Result<JournalState>>;
  remove(day: string, id: string): Promise<Result<JournalState>>;
  undo(): Promise<Result<JournalState>>;
  update(day: string, id: string, data: NoteContent, revision: number): void;
  subscribe(callback: (result: JournalSave) => void): Unsubscribe;
}
export interface CalendarApi {
  holidays(year: number, force?: boolean): Promise<Result<HolidayYear>>;
  onHolidays(callback: (state: HolidayYear) => void): Unsubscribe;
  command(
    action: CalendarAction,
    data?: CalendarInput | string,
  ): Promise<RequestMap['calendar-events']['result']>;
  onReminders(callback: (events: CalendarEvent[]) => void): Unsubscribe;
  onOpen(callback: (start: number) => void): Unsubscribe;
}
export interface PreferencesApi {
  displays(): Promise<DisplayOption[]>;
  onDisplays(callback: (displays: DisplayOption[]) => void): Unsubscribe;
  get(): Promise<RequestMap['preferences']['result']>;
  set(patch: Partial<Preferences> | null): Promise<RequestMap['preferences']['result']>;
  onOpen(callback: () => void): Unsubscribe;
}
export interface DisplayOption {
  id: number;
  label: string;
  width: number;
  height: number;
  primary: boolean;
}
export interface FocusApi {
  command(action: FocusAction): Promise<FocusState>;
  subscribe(callback: (state: FocusState) => void): Unsubscribe;
  onOpen(callback: () => void): Unsubscribe;
}

export interface TransferProgress {
  name: string;
  index: number;
  count: number;
  bytes: number;
  total: number;
}
export interface TransferResult {
  name: string;
  savedAs?: string;
  ok: boolean;
  error?: string;
}
export interface FilesApi {
  copy(files: File[]): Promise<Result<TransferResult[]>>;
  pick(): Promise<Result<TransferResult[]>>;
  open(): Promise<string>;
  destination(): Promise<string>;
  onProgress(callback: (state: TransferProgress) => void): Unsubscribe;
}

export interface Holiday {
  date: string;
  name: string;
  kind: 'holiday' | 'non-working';
  detail: string;
}
export interface HolidayYear {
  year: number;
  holidays: Holiday[];
  updatedAt: number | null;
  source: 'Argentina.gob.ar' | 'Nager.Date';
  provisional: boolean;
  loading: boolean;
  stale: boolean;
  error?: string;
}
