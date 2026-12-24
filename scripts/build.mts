import { build, transform } from 'esbuild';
import { readdir, readFile, mkdir, writeFile, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
await mkdir(out, { recursive: true });
const browserScripts = new Set(['renderer.ts', 'journal-renderer.ts', 'files-renderer.ts']);
const browserGlobals = new Map([
  ['orbito.ts', 'BitaOrbito'],
  ['recurrence.ts', 'BitaRecurrence'],
  ['capsule-rotation.ts', 'BitaRotation'],
]);
for (const name of await readdir(path.join(root, 'src'))) {
  if (!name.endsWith('.ts') || name.endsWith('.d.ts') || name === 'types.ts' || name === 'ipc.ts')
    continue;
  const source = path.join(root, 'src', name),
    outfile = path.join(out, name.replace(/\.ts$/, '.js'));
  if (browserScripts.has(name)) {
    const result = await transform(await readFile(source, 'utf8'), {
      loader: 'ts',
      target: 'es2022',
      sourcemap: 'inline',
      sourcefile: name,
    });
    await writeFile(outfile, result.code);
  } else
    await build({
      entryPoints: [source],
      outfile,
      bundle: true,
      platform: browserGlobals.has(name) ? 'browser' : 'node',
      format: browserGlobals.has(name) ? 'iife' : 'cjs',
      globalName: browserGlobals.get(name),
      packages: 'external',
      target: 'es2022',
      sourcemap: true,
    });
}
await cp(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
for (const name of (await readdir(root)).filter(
  (name) => name.endsWith('.ps1') && !name.startsWith('Iniciar '),
))
  await cp(path.join(root, name), path.join(out, name));
await cp(path.join(root, 'index.html'), path.join(out, 'index.html'));
await cp(path.join(root, 'style.css'), path.join(out, 'style.css'));
await cp(path.join(root, 'ranges.css'), path.join(out, 'ranges.css'));
await cp(path.join(root, 'holidays.css'), path.join(out, 'holidays.css'));
await cp(path.join(root, 'orbito.css'), path.join(out, 'orbito.css'));
await cp(path.join(root, 'pixel.css'), path.join(out, 'pixel.css'));
await cp(path.join(root, 'terminal.css'), path.join(out, 'terminal.css'));
await cp(path.join(root, 'pocket.css'), path.join(out, 'pocket.css'));
await cp(path.join(root, 'synthwave.css'), path.join(out, 'synthwave.css'));
await cp(path.join(root, 'interactions.css'), path.join(out, 'interactions.css'));
await writeFile(
  path.join(out, 'package.json'),
  JSON.stringify({ name: 'bita', productName: 'Bita', version: '0.3.0', main: 'main.js' }),
);
for (const name of await readdir(path.join(root, 'tests'))) {
  if (!name.endsWith('.ts')) continue;
  await build({
    entryPoints: [path.join(root, 'tests', name)],
    outfile: path.join(
      out,
      name === 'smoke.ts' ? 'smoke.js' : 'tests/' + name.replace(/\.ts$/, '.js'),
    ),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    target: 'es2022',
    sourcemap: true,
  });
}
console.log('Bita TypeScript compilada en dist.');
