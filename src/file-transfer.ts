import { open, stat, unlink } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import * as path from 'node:path';
import type { TransferProgress, TransferResult } from './types';

export const fileDestination = String.raw`\\192.168.0.192\Bita`;

export function createFileTransfer(
  destination: string,
  publish: (state: TransferProgress) => void,
) {
  let busy = false;
  return async (sources: unknown): Promise<TransferResult[]> => {
    if (busy) throw Error('Ya hay una transferencia en curso. Esperá a que termine.');
    if (
      !Array.isArray(sources) ||
      !sources.length ||
      sources.length > 200 ||
      sources.some((source) => typeof source !== 'string' || !path.isAbsolute(source))
    )
      throw Error('Elegí entre 1 y 200 archivos del equipo.');
    busy = true;
    const results: TransferResult[] = [];
    try {
      const target = await stat(destination);
      if (!target.isDirectory()) throw Error('El destino no es una carpeta.');
      for (const [index, source] of (sources as string[]).entries()) {
        const name = path.basename(source);
        let created: string | undefined;
        try {
          const info = await stat(source);
          if (!info.isFile()) throw Error('Solo se admiten archivos; las carpetas todavía no.');
          const parsed = path.parse(name);
          let handle;
          for (let suffix = 0; suffix < 10000; suffix++) {
            const candidate = path.join(
              destination,
              suffix ? `${parsed.name} (${suffix})${parsed.ext}` : name,
            );
            try {
              handle = await open(candidate, 'wx');
              created = candidate;
              break;
            } catch (error) {
              if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
            }
          }
          if (!handle || !created) throw Error('No se pudo reservar un nombre disponible.');
          let bytes = 0,
            last = 0;
          const update = () =>
            publish({ name, index: index + 1, count: sources.length, bytes, total: info.size });
          update();
          const progress = new Transform({
            transform(chunk: Buffer, _encoding, done) {
              bytes += chunk.length;
              if (Date.now() - last > 150) {
                last = Date.now();
                update();
              }
              done(null, chunk);
            },
          });
          await pipeline(createReadStream(source), progress, handle.createWriteStream());
          update();
          results.push({ name, savedAs: path.basename(created), ok: true });
          created = undefined;
        } catch (error) {
          if (created) await unlink(created).catch(() => {});
          results.push({ name, ok: false, error: (error as Error).message });
        }
      }
      return results;
    } catch {
      throw Error(
        'No se pudo acceder a la carpeta de la Raspberry. Abrila en el Explorador y comprobá la conexión y las credenciales.',
      );
    } finally {
      busy = false;
    }
  };
}
