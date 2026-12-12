import path from 'node:path';
import type { Config } from '../../config/env';
import { createCollection, type Collection } from './collection';
import { createFileStore } from './fileStore';
import { createGithubStore, verificarAcessoGithub } from './githubStore';
import type { JsonStore } from './types';

export type { Collection } from './collection';
export type { JsonStore } from './types';

/** Escolhe o driver (github ou file) conforme a configuração e monta a coleção de um recurso. */
export function createCollectionFor<T extends { id: string }>(config: Config['storage'], nome: string): Collection<T> {
  return createCollection<T>(createStoreFor<T[]>(config, nome, []), { nome });
}

/** Documento JSON avulso (`<dir>/<nome>.json`) no driver configurado. */
export function createStoreFor<T>(config: Config['storage'], nome: string, initial: T): JsonStore<T> {
  if (config.driver === 'github' && config.github) {
    const g = config.github;
    return createGithubStore<T>({
      token: g.token, owner: g.owner, repo: g.repo, branch: g.branch,
      path: `${g.dir}/${nome}.json`, initial, cacheTtlMs: g.cacheTtlMs,
    });
  }
  return createFileStore<T>({ file: path.join(config.dataDir, `${nome}.json`), initial });
}

/** Chamar na inicialização do servidor (só faz algo com o driver github). */
export async function verificarArmazenamento(config: Config['storage']): Promise<void> {
  if (config.driver === 'github' && config.github) {
    const g = config.github;
    await verificarAcessoGithub({ token: g.token, owner: g.owner, repo: g.repo, branch: g.branch });
  }
}
