import { randomUUID } from 'node:crypto';
import { ConflictError, StorageError } from '../../utils/errors';
import type { JsonStore } from './types';

export interface CollectionOptions {
  /** Nome do recurso, usado nas mensagens de commit. */
  nome: string;
  /** Tentativas quando há conflito de versão (alguém gravou no meio). Padrão: 4. */
  maxTentativas?: number;
}

/**
 * CRUD genérico sobre um JsonStore que guarda um array de registros com `id`.
 *
 * - Escritas são serializadas por uma fila em memória: requisições simultâneas nunca leem o mesmo estado antigo.
 * - Se mesmo assim a versão mudou (outra instância ou edição manual no GitHub), relê o dado atual e refaz a
 *   operação, em vez de sobrescrever a alteração alheia. Por isso as funções passadas a `mutar` têm que ser
 *   repetíveis (só dependem da lista recebida).
 * - O `id` é gerado aqui e nunca muda.
 */
export function createCollection<T extends { id: string }>(store: JsonStore<T[]>, opts: CollectionOptions) {
  const maxTentativas = opts.maxTentativas ?? 4;
  let fila: Promise<unknown> = Promise.resolve();

  function comLock<R>(fn: () => Promise<R>): Promise<R> {
    const resultado = fila.then(fn);
    fila = resultado.catch(() => undefined);
    return resultado;
  }

  /** Lê, aplica `fn` e grava só se `salvar` for true. Na 1ª tentativa usa o cache; em conflito, relê "fresco". */
  function mutar<R>(mensagem: string, fn: (lista: T[]) => { salvar: boolean; resultado: R }): Promise<R> {
    return comLock(async () => {
      for (let tentativa = 1; ; tentativa++) {
        const { data, version } = await store.read({ fresco: tentativa > 1 });
        const { salvar, resultado } = fn(data);
        if (!salvar) return resultado;
        try {
          await store.write(data, version, mensagem);
          return resultado;
        } catch (e) {
          if (!(e instanceof ConflictError)) throw e;
          if (tentativa >= maxTentativas) throw new StorageError(`Conflito de versão persistente em ${store.descricao} após ${maxTentativas} tentativas.`);
        }
      }
    });
  }

  const curto = (id: string) => id.slice(0, 8);

  return {
    descricao: store.descricao,

    async list(): Promise<T[]> {
      return (await store.read()).data;
    },

    async get(id: string): Promise<T | null> {
      return (await store.read()).data.find((r) => r.id === id) ?? null;
    },

    create(input: Omit<T, 'id'>): Promise<T> {
      const novo = { id: randomUUID(), ...input } as T;
      return mutar(`${opts.nome}: criar ${curto(novo.id)}`, (lista) => {
        lista.push(novo);
        return { salvar: true, resultado: novo };
      });
    },

    /** Atualiza campos de um registro (o id nunca muda). Devolve antes/depois, ou null se não existir. */
    update(id: string, patch: Partial<Omit<T, 'id'>>): Promise<{ before: T; after: T } | null> {
      return mutar(`${opts.nome}: atualizar ${curto(id)}`, (lista) => {
        const i = lista.findIndex((r) => r.id === id);
        if (i === -1) return { salvar: false, resultado: null };
        const before = lista[i];
        const after = { ...before, ...patch, id: before.id } as T;
        lista[i] = after;
        return { salvar: true, resultado: { before, after } };
      });
    },

    /** Remove e devolve o registro excluído (ou null se não existir). */
    remove(id: string): Promise<T | null> {
      return mutar(`${opts.nome}: excluir ${curto(id)}`, (lista) => {
        const i = lista.findIndex((r) => r.id === id);
        if (i === -1) return { salvar: false, resultado: null };
        const [removido] = lista.splice(i, 1);
        return { salvar: true, resultado: removido };
      });
    },
  };
}

export type Collection<T extends { id: string }> = ReturnType<typeof createCollection<T>>;
