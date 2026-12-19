import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { createFileTransfer } from '../src/file-transfer';

test('copia contenido, conserva originales y duplicados; informa progreso y errores por archivo', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'bita-transfer-'));
  try {
    const dest = path.join(root, 'dest');
    await mkdir(dest);
    const source = path.join(root, 'imagen.png');
    await writeFile(source, 'imagen nueva');
    await writeFile(path.join(dest, 'imagen.png'), 'original');
    const updates: number[] = [];
    const copy = createFileTransfer(dest, (state) => updates.push(state.bytes));
    const result = await copy([source, path.join(root, 'missing'), dest]);
    assert.equal(result[0].savedAs, 'imagen (1).png');
    assert.equal(await readFile(path.join(dest, 'imagen (1).png'), 'utf8'), 'imagen nueva');
    assert.equal(await readFile(path.join(dest, 'imagen.png'), 'utf8'), 'original');
    assert.equal(await readFile(source, 'utf8'), 'imagen nueva');
    assert.equal(result[1].ok, false);
    assert.equal(result[2].ok, false);
    assert.equal(updates.at(-1), Buffer.byteLength('imagen nueva'));
    await assert.rejects(copy(['relative']), /Elegí/);
    await assert.rejects(copy([]), /Elegí/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('el destino desconectado devuelve un error útil y libera el estado ocupado', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'bita-transfer-'));
  try {
    const copy = createFileTransfer(path.join(root, 'missing'), () => {});
    await assert.rejects(copy([path.join(root, 'file')]), /Raspberry/);
    await assert.rejects(copy([path.join(root, 'file')]), /Raspberry/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
