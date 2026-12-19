import type { BrowserWindow } from 'electron';

// Raising the native window does not activate it or interrupt typing in another app.
export function keepWindowOnTop(
  win: Pick<
    BrowserWindow,
    | 'isDestroyed'
    | 'isVisible'
    | 'isMinimized'
    | 'isFocused'
    | 'isAlwaysOnTop'
    | 'setAlwaysOnTop'
    | 'moveTop'
  >,
) {
  function restore() {
    if (win.isDestroyed() || !win.isVisible() || win.isMinimized() || win.isFocused()) return;
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
  }
  // Reordering an already-topmost window dismisses Windows' native select popup.
  // Poll only repairs a lost flag; lifecycle events can still explicitly restore it.
  const timer = setInterval(() => {
    if (!win.isDestroyed() && !win.isAlwaysOnTop()) restore();
  }, 3000);
  timer.unref();
  return { restore, dispose: () => clearInterval(timer) };
}
