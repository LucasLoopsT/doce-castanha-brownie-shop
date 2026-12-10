import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ConflictError, StorageError } from '../../utils/errors';
import type { JsonStore } from './types';

const sha1 = (texto: string) => createHash('sha1').update(texto).digest('hex');

/**
 * Driver local (desenvolvimento e testes). Gravação atômica: arquivo temporário + fsync + rename,
 * com cópia do anterior em `.bak`. Arquivo corrompido NUNCA é sobrescrito: a operação falha.
 */
export function createFileStore<T>(opts: { file: string; initial: T }): JsonStore<T> {
  async function ler(): Promise<{ texto: string; data: T } | null> {
    let texto: string;
    try {
      texto = await fs.readFile(opts.file, 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw new StorageError(`Não foi possível ler ${opts.file}.`);
    }
    try {
      return { texto, data: JSON.parse(texto) as T };
    } catch {
      throw new StorageError(`${opts.file} está corrompido. O backup anterior fica em ${opts.file}.bak.`);
    }
  }

  return {
    descricao: opts.file,

    async read() {
      const atual = await ler();
      return atual ? { data: atual.data, version: sha1(atual.texto) } : { data: structuredClone(opts.initial), version: null };
    },

    async write(data, version) {
      const atual = await ler();
      if ((atual ? sha1(atual.texto) : null) !== version) throw new ConflictError();
      const texto = JSON.stringify(data, null, 2) + '\n';
      const tmp = `${opts.file}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
      try {
        await fs.mkdir(path.dirname(opts.file), { recursive: true });
        const fh = await fs.open(tmp, 'w');
        try {
          await fh.writeFile(texto, 'utf8');
          await fh.sync();
        } finally {
          await fh.close();
        }
        if (atual) await fs.copyFile(opts.file, `${opts.file}.bak`);
        await fs.rename(tmp, opts.file);
      } catch (e) {
        await fs.rm(tmp, { force: true });
        throw new StorageError(`Falha ao gravar ${opts.file}: ${(e as Error).message}`);
      }
      return sha1(texto);
    },
  };
}
