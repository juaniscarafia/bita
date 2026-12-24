type CalendarEvent = import('./types').CalendarEvent;
type CalendarAction = import('./types').CalendarAction;
type CalendarInput = import('./types').CalendarInput;
type Preferences = import('./types').Preferences;
type CompactMode = import('./types').CompactMode;
type FocusState = import('./types').FocusState;
type FocusAction = import('./types').FocusAction;
type WeatherData = import('./types').WeatherData;
type WeatherCondition = import('./types').WeatherCondition;
type SpotifyState = import('./types').SpotifyState;
type AudioLevel = import('./types').AudioLevel;
type JournalState = import('./types').JournalState;
type JournalEntry = import('./types').JournalEntry;
declare const BitaRecurrence: typeof import('./recurrence');
declare const BitaRotation: typeof import('./capsule-rotation');
interface Window {
  bitaFiles: import('./types').FilesApi;
  isla: import('./types').DesktopApi;
  bitaJournal: import('./types').JournalApi;
  bitaCalendar: import('./types').CalendarApi;
  bitaPreferences: import('./types').PreferencesApi;
  bitaFocus: import('./types').FocusApi;
  bitaMeter: { subscribe(callback: (level: AudioLevel) => void): () => void };
  bitaAudio: { adjust(delta: number): Promise<number | null> };
}

declare const BitaOrbito: typeof import('./orbito');
