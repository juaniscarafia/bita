import { packager } from '@electron/packager';
import { mkdir, readdir, cp, readFile, mkdtemp, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
await mkdir(path.join(root, 'artifacts'), { recursive: true });
const stage = await mkdtemp(path.join(root, 'artifacts', 'stage-'));
for (const name of await readdir(dist)) {
  if (name === 'tests' || /^smoke\.js/.test(name) || /^export-icons\.js/.test(name)) continue;
  await cp(path.join(dist, name), path.join(stage, name), { recursive: true });
}
const version = (
  JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8')) as { version: string }
).version;
await writeFile(
  path.join(stage, 'package.json'),
  JSON.stringify({ name: 'bita', productName: 'Bita', version, main: 'main.js' }),
);
const electronVersion = (
  JSON.parse(
    await readFile(path.join(root, 'node_modules', 'electron', 'package.json'), 'utf8'),
  ) as { version: string }
).version;
const result = await packager({
  dir: stage,
  name: 'Bita',
  platform: 'win32',
  arch: 'x64',
  electronVersion,
  out: path.join(root, 'artifacts'),
  icon: path.join(dist, 'assets', 'bita.ico'),
  overwrite: true,
  asar: false,
  prune: false,
  appVersion: version,
  win32metadata: {
    CompanyName: 'Bita',
    FileDescription: 'Bita · Tu bitácora del día',
    ProductName: 'Bita',
    InternalName: 'Bita',
    OriginalFilename: 'Bita.exe',
  },
});
console.log('Aplicación empaquetada:', result[0]);
