import { errorMessage } from './validation';
import type { BrowserWindow } from 'electron';
import { sendTo } from './ipc';
import { app, Tray, Menu, dialog, Notification } from 'electron';
import { image } from './branding';
function icon() {
  return image(32, true);
}
function createTray(win: BrowserWindow) {
  let testNotice: Notification | undefined;
  const tray = new Tray(icon());
  tray.setToolTip('Bita · Tu bitácora del día');
  const launch = { path: process.execPath, args: app.isPackaged ? [] : [`"${app.getAppPath()}"`] };
  function startup() {
    const settings = app.getLoginItemSettings(launch);
    return settings.launchItems?.some((item) => item.name === 'Isla' && item.enabled) || false;
  }
  function show() {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    sendTo(win.webContents, 'open-island');
    refresh();
  }
  function hide() {
    sendTo(win.webContents, 'collapse');
    win.hide();
    refresh();
  }
  function menu() {
    return Menu.buildFromTemplate([
      { label: 'Bita', enabled: false },
      { label: 'Abrir Bita', click: show },
      { label: 'Ocultar Bita', enabled: win.isVisible(), click: hide },
      {
        label: 'Personalizar…',
        click: () => {
          show();
          sendTo(win.webContents, 'preferences-open');
        },
      },
      { type: 'separator' },
      {
        label: 'Iniciar con Windows',
        type: 'checkbox',
        checked: startup(),
        click: (item) => {
          try {
            app.setLoginItemSettings({
              ...launch,
              name: 'Isla',
              openAtLogin: item.checked,
              enabled: item.checked,
            });
            if (startup() !== item.checked)
              throw Error(
                'Windows no confirmó el cambio. Revisá Aplicaciones de inicio en la configuración del sistema.',
              );
          } catch (error) {
            dialog.showErrorBox('Inicio de Bita', errorMessage(error));
          }
          refresh();
        },
      },
      {
        label: 'Probar notificación',
        click: () => {
          testNotice = new Notification({
            title: 'Bita',
            body: 'Tus notificaciones ya tienen identidad propia.',
            icon: image(),
          });
          testNotice.on('failed', (error) =>
            dialog.showErrorBox('Notificaciones de Bita', String(error)),
          );
          testNotice.show();
        },
      },
      { type: 'separator' },
      { label: 'Salir de Bita', click: () => app.quit() },
    ]);
  }
  function refresh() {
    tray.setContextMenu(menu());
  }
  refresh();
  tray.on('click', show);
  tray.on('right-click', refresh);
  return { tray, show, popup: () => menu().popup({ window: win }) };
}
export { createTray, icon };
