import { createHolidays } from './holidays';
import { createFileTransfer, fileDestination } from './file-transfer';
import { dialog } from 'electron';
import { handle, onMessage, sendTo } from './ipc';
import { errorMessage } from './validation';
import { run as verifyInstall, verifyHolidays } from './verify-bita';
import { createAudioMeter } from './audio-meter';
import { createEvents } from './calendar-events';
import { createTimer } from './focus-timer';
import { createJournal } from './journal';
import { createTray } from './tray';
import { image as brandingImage } from './branding';
import { app, BrowserWindow, screen, Menu, Notification, shell, powerMonitor } from 'electron';
import * as fs from 'node:fs';
import * as spotify from './spotify';
import { weather } from './weather';
import * as path from 'node:path';
import { createPreferences, positionX, selectDisplay } from './preferences';
import { keepWindowOnTop } from './window-priority';
let win: BrowserWindow,
  isExpanded = false,
  controls: ReturnType<typeof createTray>,
  focusInterval: ReturnType<typeof setInterval> | undefined,
  focusNotification: Notification | undefined,
  eventInterval: ReturnType<typeof setInterval> | undefined,
  holidayInterval: ReturnType<typeof setInterval> | undefined,
  journal: ReturnType<typeof createJournal> | undefined,
  audioMeter: ReturnType<typeof createAudioMeter> | undefined;
const eventNotifications = new Set<Notification>();
const userDataDirectory = path.join(app.getPath('appData'), 'isla');
fs.mkdirSync(userDataDirectory, { recursive: true });
app.setPath('userData', userDataDirectory);
app.setName('Bita');
app.setAppUserModelId('Bita.Desktop');
if (!app.requestSingleInstanceLock()) app.quit();
else
  app.whenReady().then(() => {
    const preferenceFile = path.join(app.getPath('userData'), 'preferences.json');

    const preferences = createPreferences({
      load: () => JSON.parse(fs.readFileSync(preferenceFile, 'utf8')),
      save: (data) => {
        fs.mkdirSync(path.dirname(preferenceFile), { recursive: true });
        fs.writeFileSync(preferenceFile + '.tmp', JSON.stringify(data));
        fs.renameSync(preferenceFile + '.tmp', preferenceFile);
      },
    });
    const shortcutDir = path.join(
      app.getPath('appData'),
      'Microsoft',
      'Windows',
      'Start Menu',
      'Programs',
    );
    fs.mkdirSync(shortcutDir, { recursive: true });
    const iconPath = path.join(__dirname, 'assets', 'bita.ico');
    const shortcutOk = shell.writeShortcutLink(path.join(shortcutDir, 'Bita.lnk'), 'create', {
      target: process.execPath,
      args: app.isPackaged ? '' : `"${app.getAppPath()}"`,
      cwd: __dirname,
      description: 'Bita · Tu bitácora del día',
      icon: iconPath,
      iconIndex: 0,
      appUserModelId: 'Bita.Desktop',
    });
    if (!shortcutOk) console.error('No se pudo registrar el acceso de Bita en Inicio.');
    if (app.isPackaged) {
      const oldRuntime = path.join(
        process.env.LOCALAPPDATA || path.dirname(app.getPath('appData')),
        'Isla',
      );
      const oldExe = path.join(oldRuntime, 'node_modules', 'electron', 'dist', 'electron.exe');
      const oldStartup = app.getLoginItemSettings({ path: oldExe, args: [`"${oldRuntime}"`] });
      if (
        oldStartup.launchItems?.some(
          (item) =>
            item.name === 'Isla' &&
            item.enabled &&
            item.path.toLowerCase() === oldExe.toLowerCase(),
        )
      )
        app.setLoginItemSettings({
          name: 'Isla',
          path: process.execPath,
          args: [],
          openAtLogin: true,
          enabled: true,
        });
    }
    win = new BrowserWindow({
      icon: brandingImage(),
      width: 440,
      height: 64,
      transparent: true,
      frame: false,
      resizable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    const windowPriority = keepWindowOnTop(win);
    win.on('show', windowPriority.restore);
    win.on('restore', windowPriority.restore);
    win.on('closed', windowPriority.dispose);
    powerMonitor.on('resume', windowPriority.restore);
    powerMonitor.on('unlock-screen', windowPriority.restore);
    function chosenDisplay() {
      return selectDisplay(
        screen.getAllDisplays(),
        screen.getPrimaryDisplay().id,
        preferences.get().monitorId,
      );
    }
    function windowWidth() {
      return Math.min(440, chosenDisplay().workArea.width);
    }
    function displayOptions() {
      const primaryId = screen.getPrimaryDisplay().id;
      return screen.getAllDisplays().map((display, index) => ({
        id: display.id,
        label: display.label || 'Monitor ' + (index + 1),
        width: display.size.width,
        height: display.size.height,
        primary: display.id === primaryId,
      }));
    }
    handle('displays', () => displayOptions());
    function place(expanded = false) {
      const b = chosenDisplay().workArea;
      const width = windowWidth();
      win.setBounds({
        x: positionX(b, width, preferences.get().position),
        y: b.y,
        width,
        height: expanded ? 470 : 64,
      });
    }
    place();
    win.loadFile('index.html');
    win.once('ready-to-show', () => win.showInactive());
    function refreshDisplays() {
      const height = win.getSize()[1];
      place(isExpanded);
      win.setSize(windowWidth(), height);
      sendTo(win.webContents, 'displays-changed', displayOptions());
      windowPriority.restore();
    }
    screen.on('display-metrics-changed', refreshDisplays);
    screen.on('display-added', refreshDisplays);
    screen.on('display-removed', refreshDisplays);
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e) => e.preventDefault());
    audioMeter = createAudioMeter((level) => {
      if (!win.isDestroyed() && !win.webContents.isDestroyed())
        sendTo(win.webContents, 'audio-level', level);
    });
    win.on('show', () => audioMeter!.start());
    win.on('hide', () => audioMeter!.stop());
    win.webContents.once('did-finish-load', () => {
      if (win.isVisible()) audioMeter!.start();
    });
    powerMonitor.on('suspend', () => audioMeter!.stop());
    powerMonitor.on('resume', () => {
      if (win.isVisible()) audioMeter!.start();
    });
    controls = createTray(win);
    const transferFiles = createFileTransfer(fileDestination, (state) => {
      if (!win.isDestroyed()) sendTo(win.webContents, 'files-progress', state);
    });
    const transfer = async (paths: unknown) => {
      try {
        return await transferFiles(paths);
      } catch (error) {
        return { error: errorMessage(error) };
      }
    };
    handle('files-destination', () => fileDestination);
    handle('files-open', () => shell.openPath(fileDestination));
    handle('files-copy', (_event, paths) => transfer(paths));
    handle('files-pick', async () => {
      const selection = await dialog.showOpenDialog(win, {
        properties: ['openFile', 'multiSelections'],
        title: 'Enviar archivos a la Raspberry',
      });
      return selection.canceled ? [] : transfer(selection.filePaths);
    });
    const journalFile = path.join(app.getPath('userData'), 'journal.json');
    journal = createJournal({
      load: () =>
        fs.existsSync(journalFile) ? JSON.parse(fs.readFileSync(journalFile, 'utf8')) : {},
      save: (notes) => {
        fs.mkdirSync(path.dirname(journalFile), { recursive: true });
        const backup = path.join(path.dirname(journalFile), 'journal-before-multiple-notes.json');
        if (
          fs.existsSync(journalFile) &&
          !fs.existsSync(backup) &&
          JSON.parse(fs.readFileSync(journalFile, 'utf8')).version !== 2
        )
          fs.copyFileSync(journalFile, backup, fs.constants.COPYFILE_EXCL);
        fs.writeFileSync(journalFile + '.tmp', JSON.stringify(notes));
        fs.renameSync(journalFile + '.tmp', journalFile);
      },
      onSaved: (result) => {
        if (!win.isDestroyed()) sendTo(win.webContents, 'journal-saved', result);
      },
    });
    handle('journal-get', (_, day) => {
      try {
        return journal!.get(day);
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    handle('journal-create', (_, day) => {
      try {
        return journal!.create(day);
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    handle('journal-remove', (_, day, id) => {
      try {
        return journal!.remove(day, id);
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    handle('journal-undo', () => {
      try {
        return journal!.undo();
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    onMessage('journal-update', (_, day, id, data, revision) => {
      try {
        journal!.update(day, id, data, revision);
      } catch (error) {
        sendTo(win.webContents, 'journal-saved', { day, id, revision, ok: false });
      }
    });
    const timerFile = path.join(app.getPath('userData'), 'focus-timer.json');
    const focusTimer = createTimer({
      load: () => JSON.parse(fs.readFileSync(timerFile, 'utf8')),
      save: (state) => {
        fs.mkdirSync(path.dirname(timerFile), { recursive: true });
        fs.writeFileSync(timerFile + '.tmp', JSON.stringify(state));
        fs.renameSync(timerFile + '.tmp', timerFile);
      },
      onComplete: (mode) => {
        if (Notification.isSupported()) {
          focusNotification = new Notification({
            title: 'Bita · ' + (mode === 'focus' ? 'Sesión completada' : 'Terminó el descanso'),
            body:
              mode === 'focus'
                ? 'Buen momento para hacer una pausa.'
                : 'Cuando quieras, podés comenzar otra sesión.',
            icon: brandingImage(),
          });
          focusNotification.on('click', () => {
            controls.show();
            sendTo(win.webContents, 'focus-open');
          });
          focusNotification.on('failed', () => {});
          focusNotification.show();
        }
      },
    });
    handle('focus-timer', (_, action) => focusTimer.command(action));
    const holidayFile = path.join(app.getPath('userData'), 'holidays-ar.json');
    const holidays = createHolidays({
      load: () => JSON.parse(fs.readFileSync(holidayFile, 'utf8')),
      save: (data) => {
        fs.writeFileSync(holidayFile + '.tmp', JSON.stringify(data));
        fs.renameSync(holidayFile + '.tmp', holidayFile);
      },
      onUpdate: (state) => {
        if (!win.isDestroyed() && !win.webContents.isDestroyed())
          sendTo(win.webContents, 'holidays-updated', state);
      },
    });
    let holidayViewYear = new Date().getFullYear();
    handle('calendar-holidays', (_event, year, force) => {
      try {
        const state = holidays.get(year, force === true);
        holidayViewYear = year;
        return state;
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    const refreshHolidays = () => {
      const year = new Date().getFullYear();
      for (const target of new Set([year, year + 1, holidayViewYear]))
        if (target >= 2000 && target <= 2100) holidays.get(target);
    };
    refreshHolidays();
    holidayInterval = setInterval(refreshHolidays, 300000);
    powerMonitor.on('resume', refreshHolidays);
    const eventFile = path.join(app.getPath('userData'), 'calendar-events.json');
    const events = createEvents({
      load: () => JSON.parse(fs.readFileSync(eventFile, 'utf8')),
      save: (data) => {
        fs.mkdirSync(path.dirname(eventFile), { recursive: true });
        const beforeRanges = path.join(
          path.dirname(eventFile),
          'calendar-events-before-ranges.json',
        );
        if (
          data.some((event) => event.allDay) &&
          fs.existsSync(eventFile) &&
          !fs.existsSync(beforeRanges)
        )
          fs.copyFileSync(eventFile, beforeRanges, fs.constants.COPYFILE_EXCL);
        fs.writeFileSync(eventFile + '.tmp', JSON.stringify(data));
        fs.renameSync(eventFile + '.tmp', eventFile);
      },
      onReminder: (event) => {
        if (!Notification.isSupported()) return;
        const notice = new Notification({
          title: 'Bita · ' + event.title,
          body:
            event.allDay && event.end !== undefined
              ? 'Del ' +
                new Date(event.start).toLocaleDateString('es-AR') +
                ' al ' +
                new Date(event.end - 1).toLocaleDateString('es-AR')
              : new Date(event.start).toLocaleString('es-AR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
          icon: brandingImage(),
        });
        eventNotifications.add(notice);
        notice.on('close', () => eventNotifications.delete(notice));
        notice.on('failed', () => eventNotifications.delete(notice));
        notice.on('click', () => {
          try {
            events.command('acknowledge', event.id);
            publishReminders();
          } catch (error) {
            console.error('Recordatorio:', errorMessage(error));
          }
          controls.show();
          sendTo(win.webContents, 'calendar-open', event.start);
        });
        notice.show();
      },
    });
    function publishReminders() {
      if (!win.isDestroyed()) sendTo(win.webContents, 'calendar-reminders', events.reminders());
    }
    handle('calendar-events', (_, action, data) => {
      try {
        const result = events.command(action, data);
        publishReminders();
        return { events: result, reminders: events.reminders() };
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    eventInterval = setInterval(() => {
      try {
        events.tick();
        publishReminders();
      } catch (error) {
        console.error('Calendario:', errorMessage(error));
      }
    }, 15000);
    focusInterval = setInterval(() => {
      if (!win.isDestroyed()) sendTo(win.webContents, 'focus-state', focusTimer.get());
    }, 1000);
    app.on('second-instance', (_, argv) => {
      if (argv.includes('--quit')) app.quit();
      else controls.show();
    });
    onMessage('options', () => controls.popup());
    handle('preferences', (_, patch) => {
      try {
        if (patch === undefined) return { preferences: preferences.get() };
        const result = preferences.set(patch);
        const height = win.getSize()[1];
        place(isExpanded);
        win.setSize(windowWidth(), height);
        return { preferences: result };
      } catch (error) {
        return { error: errorMessage(error) };
      }
    });
    win.on('blur', () => {
      if (isExpanded) sendTo(win.webContents, 'collapse');
    });
    onMessage('expand', (_, value) => {
      isExpanded = value === true;
      place(isExpanded);
    });
    onMessage('resize', (_, height) => {
      if (Number.isFinite(height) && height >= 48 && height <= 800)
        win.setSize(windowWidth(), Math.ceil(height));
    });
    onMessage('quit', () => app.quit());
    handle('media', async (_, action) => {
      try {
        return (await spotify.request(action)).ok === true;
      } catch {
        return false;
      }
    });
    handle('spotify-state', async () => {
      try {
        return await spotify.request('state');
      } catch {
        return { available: false, error: true };
      }
    });
    handle('spotify-seek', async (_, options) => {
      try {
        return (await spotify.request('seek', options)).ok === true;
      } catch {
        return false;
      }
    });
    handle('weather', (_, city) => weather(city));
    handle('volume', async (_, delta) => {
      try {
        return (await spotify.request('volume', { delta })).level;
      } catch {
        return null;
      }
    });
    Menu.setApplicationMenu(null);
    if (process.argv.includes('--verify-install') || process.argv.includes('--verify-layout'))
      win.webContents.once('did-finish-load', () => verifyInstall(win));
    if (process.argv.includes('--verify-holidays'))
      win.webContents.once('did-finish-load', () => verifyHolidays(win));
  });
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => {
  audioMeter?.stop();
  try {
    journal?.flush();
  } catch (error) {
    console.error('Bitácora:', errorMessage(error));
  }
  clearInterval(focusInterval);
  clearInterval(eventInterval);
  clearInterval(holidayInterval);
  spotify.stop();
});
