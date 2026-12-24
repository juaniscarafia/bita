import type { BrowserWindow, ShortcutDetails, Rectangle } from 'electron';
import { errorMessage } from './validation';
interface Verification {
  name: string;
  version: string;
  executable: string;
  packaged: boolean;
  shortcut?: ShortcutDetails;
  collapsed?: Rectangle;
  expanded?: Rectangle;
  sameWidth?: boolean;
  displayIds?: number[];
  displayId?: number;
  rightClearance?: number;
  notification?: string;
  error?: string;
}
import { image as brandingImage } from './branding';
import { app, shell, Notification, screen } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
export async function verifyHolidays(win: BrowserWindow) {
  const file = path.join(
    process.env.LOCALAPPDATA || path.dirname(app.getPath('appData')),
    'Bita',
    'holidays-verification.json',
  );
  try {
    const result = await win.webContents.executeJavaScript(`(async()=>{
      await requestHolidayYear(2026);await requestHolidayYear(2027);
      const calendar2026=holidayYears.get(2026),calendar2027=holidayYears.get(2027);
      view=new Date(2026,11,1);selectedDate=new Date(2026,11,25);calendar();
      const christmas=document.querySelector('#holidayDetails').textContent;
      const dates=[...document.querySelectorAll('#days .isHoliday,#days .isNonWorking')].map(cell=>cell.textContent);
      if(!calendar2026?.holidays.length||!calendar2027?.holidays.length||!dates.includes('25')||!christmas.includes('Navidad'))throw Error('La interfaz instalada no muestra los feriados guardados.');
      const result={year2026:{count:calendar2026.holidays.length,source:calendar2026.source},year2027:{count:calendar2027.holidays.length,source:calendar2027.source},decemberMarkers:dates,christmas,status:document.querySelector('#holidayStatus').textContent};
      selectedDate=new Date();calendar();expand(true);document.querySelector('[data-tab="calendar"]').click();
      return result;
    })()`);
    fs.writeFileSync(file, JSON.stringify({ ok: true, ...result }, null, 2));
  } catch (error) {
    fs.writeFileSync(file, JSON.stringify({ ok: false, error: errorMessage(error) }, null, 2));
  }
}
export const run = async (win: BrowserWindow & { bitaVerificationNotice?: Notification }) => {
  const pause = () => new Promise((resolve) => setTimeout(resolve, 200));
  const file = path.join(
    process.env.LOCALAPPDATA || path.dirname(app.getPath('appData')),
    'Bita',
    'verification.json',
  );
  const result: Verification = {
    name: app.getName(),
    version: app.getVersion(),
    executable: process.execPath,
    packaged: app.isPackaged,
  };
  const save = () => fs.writeFileSync(file, JSON.stringify(result, null, 2));
  try {
    result.shortcut = shell.readShortcutLink(
      path.join(
        app.getPath('appData'),
        'Microsoft',
        'Windows',
        'Start Menu',
        'Programs',
        'Bita.lnk',
      ),
    );
    await win.webContents.executeJavaScript('expand(false)');
    await pause();
    result.collapsed = win.getBounds();
    await win.webContents.executeJavaScript('expand(true)');
    await pause();
    result.expanded = win.getBounds();
    await win.webContents.executeJavaScript('expand(false)');
    await pause();
    result.sameWidth = result.collapsed.width === result.expanded.width;
    result.displayIds = screen.getAllDisplays().map((display) => display.id);
    const display = screen.getDisplayMatching(result.collapsed);
    result.displayId = display.id;
    result.rightClearance =
      display.workArea.x + display.workArea.width - result.collapsed.x - result.collapsed.width;
    if (process.argv.includes('--verify-layout')) {
      save();
      return;
    }
    result.notification = 'pending';
    save();
    const notification = new Notification({
      title: 'Bita · Prueba de identidad',
      body: 'Esta notificación debe aparecer como Bita, con su icono.',
      icon: brandingImage(),
    });
    win.bitaVerificationNotice = notification;
    notification.on('show', () => {
      result.notification = 'shown';
      save();
    });
    notification.on('failed', (error) => {
      result.notification = String(error);
      save();
    });
    notification.show();
  } catch (error) {
    result.error = errorMessage(error);
    save();
  }
};
