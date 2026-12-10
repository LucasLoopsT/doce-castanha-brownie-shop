import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createCollection } from '../src/services/storage/collection';
import { createFileStore } from '../src/services/storage/fileStore';
import { createGithubStore } from '../src/services/storage/githubStore';
import { StorageError } from '../src/utils/errors';
import { criarGithubFalso, tempDir } from './helpers';

interface Item { id: string; nome: string }

/** A mesma bateria roda nos dois drivers: o contrato da coleção não pode depender de onde os dados ficam. */
async function crud(colecao: ReturnType<typeof createCollection<Item>>) {
  assert.deepEqual(await colecao.list(), []);
  const a = await colecao.create({ nome: 'A' });
  assert.match(a.id, /^[0-9a-f-]{36}$/);
  const b = await colecao.create({ nome: 'B' });
  assert.deepEqual((await colecao.list()).map((i) => i.nome), ['A', 'B']);
  assert.equal((await colecao.get(a.id))?.nome, 'A');
  assert.equal(await colecao.get('inexistente'), null);

  const r = await colecao.update(a.id, { nome: 'A2', id: 'tentativa-de-trocar' } as Partial<Item>);
  assert.equal(r?.after.id, a.id);
  assert.equal(r?.before.nome, 'A');
  assert.equal(r?.after.nome, 'A2');
  assert.equal(await colecao.update('inexistente', { nome: 'x' }), null);

  assert.equal((await colecao.remove(b.id))?.nome, 'B');
  assert.equal(await colecao.remove(b.id), null);
  assert.deepEqual((await colecao.list()).map((i) => i.nome), ['A2']);
}

test('coleção (arquivo): CRUD completo', async () => {
  const t = await tempDir();
  try { await crud(createCollection<Item>(createFileStore<Item[]>({ file: path.join(t.dir, 'itens.json'), initial: [] }), { nome: 'itens' })); }
  finally { await t.limpar(); }
});

test('coleção (GitHub): CRUD completo', async () => {
  const gh = criarGithubFalso();
  const store = createGithubStore<Item[]>({ token: gh.token, owner: gh.owner, repo: gh.repo, branch: gh.branch, path: 'data/itens.json', initial: [], cacheTtlMs: 60_000, fetchImpl: gh.fetch });
  await crud(createCollection<Item>(store, { nome: 'itens' }));
  // 2 criações + 1 edição + 1 exclusão; operações em registro inexistente não gravam nem geram commit
  assert.equal(gh.commits.length, 4);
  assert.ok(gh.commits.every((c) => c.endsWith('[skip ci]')));
});

test('coleção: 20 criações simultâneas não perdem nenhuma (fila de escrita)', async () => {
  const gh = criarGithubFalso();
  const store = createGithubStore<Item[]>({ token: gh.token, owner: gh.owner, repo: gh.repo, branch: gh.branch, path: 'data/itens.json', initial: [], cacheTtlMs: 60_000, fetchImpl: gh.fetch });
  const c = createCollection<Item>(store, { nome: 'itens' });
  await Promise.all(Array.from({ length: 20 }, (_, i) => c.create({ nome: `n${i}` })));
  assert.equal((await c.list()).length, 20);
  assert.equal(JSON.parse(gh.texto('data/itens.json')!).length, 20);
});

test('coleção (GitHub): edição externa no meio → relê o dado atual e refaz a operação, preservando a edição alheia', async () => {
  const gh = criarGithubFalso();
  const store = createGithubStore<Item[]>({ token: gh.token, owner: gh.owner, repo: gh.repo, branch: gh.branch, path: 'data/itens.json', initial: [], cacheTtlMs: 60_000, fetchImpl: gh.fetch });
  const c = createCollection<Item>(store, { nome: 'itens' });
  await c.create({ nome: 'A' }); // popula o cache com o sha atual
  gh.editarExternamente('data/itens.json', JSON.stringify([{ id: 'externo-1', nome: 'Editado por fora' }]));
  const novo = await c.create({ nome: 'B' }); // 1ª tentativa usa cache velho → 409 → relê fresco → 2ª passa
  const final = JSON.parse(gh.texto('data/itens.json')!) as Item[];
  assert.deepEqual(final.map((i) => i.nome), ['Editado por fora', 'B']);
  assert.equal(final[1].id, novo.id);
});

test('coleção: conflito que nunca se resolve vira StorageError (sem laço infinito)', async () => {
  const gh = criarGithubFalso();
  const store = createGithubStore<Item[]>({ token: gh.token, owner: gh.owner, repo: gh.repo, branch: gh.branch, path: 'data/itens.json', initial: [], cacheTtlMs: 0, fetchImpl: gh.fetch });
  const original = store.read.bind(store);
  store.read = async (o) => { const r = await original(o); gh.editarExternamente('data/itens.json', '[]'); return r; }; // muda logo após cada leitura
  const c = createCollection<Item>(store, { nome: 'itens', maxTentativas: 3 });
  await assert.rejects(c.create({ nome: 'x' }), (e: Error) => e instanceof StorageError && /Conflito de versão persistente/.test(e.message));
});

test('coleção (arquivo): arquivo corrompido não é sobrescrito', async () => {
  const t = await tempDir();
  try {
    const arq = path.join(t.dir, 'itens.json');
    await fs.writeFile(arq, '{ quebrado');
    const c = createCollection<Item>(createFileStore<Item[]>({ file: arq, initial: [] }), { nome: 'itens' });
    await assert.rejects(c.create({ nome: 'x' }), (e: Error) => e instanceof StorageError && /corrompido/.test(e.message));
    assert.equal(await fs.readFile(arq, 'utf8'), '{ quebrado');
  } finally { await t.limpar(); }
});

test('coleção (arquivo): grava .bak do estado anterior e JSON legível', async () => {
  const t = await tempDir();
  try {
    const arq = path.join(t.dir, 'itens.json');
    const c = createCollection<Item>(createFileStore<Item[]>({ file: arq, initial: [] }), { nome: 'itens' });
    await c.create({ nome: 'A' });
    await c.create({ nome: 'B' });
    assert.equal(JSON.parse(await fs.readFile(`${arq}.bak`, 'utf8')).length, 1);
    assert.equal(JSON.parse(await fs.readFile(arq, 'utf8')).length, 2);
  } finally { await t.limpar(); }
});
