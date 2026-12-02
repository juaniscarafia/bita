import type { BrowserWindow } from 'electron';

// Raising the native window does not activate it or interrupt typing in another app.
export function keepWindowOnTop(
  win: Pick<
    BrowserWindow,
    'isDestroyed' | 'isVisible' | 'isMinimized' | 'setAlwaysOnTop' | 'moveTop'
  >,
) {
  function restore() {
    if (win.isDestroyed() || !win.isVisible() || win.isMinimized()) return;
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
  }
  const timer = setInterval(restore, 3000);
  timer.unref();
  return { restore, dispose: () => clearInterval(timer) };
}
