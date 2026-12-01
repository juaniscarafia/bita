import { app } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { image } from './branding';
app.whenReady().then(() => {
  try {
    const dir = path.join(__dirname, 'assets');
    fs.mkdirSync(dir, { recursive: true });
    const png = image(256).toPNG();
    fs.writeFileSync(path.join(dir, 'bita.png'), png);
    fs.writeFileSync(path.join(dir, 'bita-tray.png'), image(32, true).toPNG());
    const header = Buffer.alloc(22);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(1, 4);
    header.writeUInt16LE(1, 10);
    header.writeUInt16LE(32, 12);
    header.writeUInt32LE(png.length, 14);
    header.writeUInt32LE(22, 18);
    fs.writeFileSync(path.join(dir, 'bita.ico'), Buffer.concat([header, png]));
    console.log(dir);
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
