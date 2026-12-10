import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGithubStore, verificarAcessoGithub } from '../src/services/storage/githubStore';
import { ConflictError, StorageError } from '../src/utils/errors';
import { criarGithubFalso } from './helpers';

function novo(extra: { cacheTtlMs?: number; grande?: boolean; token?: string; now?: () => number } = {}) {
  const gh = criarGithubFalso({ grande: extra.grande });
  const store = createGithubStore<{ n: number }[]>({
    token: extra.token ?? gh.token, owner: gh.owner, repo: gh.repo, branch: gh.branch, path: 'data/itens.json',
    initial: [], cacheTtlMs: extra.cacheTtlMs ?? 0, fetchImpl: gh.fetch, now: extra.now,
  });
  return { gh, store };
}

test('github: arquivo inexistente devolve o valor inicial com version null', async () => {
  const { store } = novo();
  assert.deepEqual(await store.read(), { data: [], version: null });
});

test('github: grava (cria o arquivo), relê e atualiza com o sha anterior; commit leva [skip ci]', async () => {
  const { gh, store } = novo();
  const v1 = await store.write([{ n: 1 }], null, 'itens: criar 1');
  const lido = await store.read();
  assert.deepEqual(lido.data, [{ n: 1 }]);
  assert.equal(lido.version, v1);
  const v2 = await store.write([{ n: 1 }, { n: 2 }], v1, 'itens: criar 2');
  assert.notEqual(v1, v2);
  assert.deepEqual(gh.commits, ['itens: criar 1 [skip ci]', 'itens: criar 2 [skip ci]']);
  assert.deepEqual(JSON.parse(gh.texto('data/itens.json')!), [{ n: 1 }, { n: 2 }]);
});

test('github: sha desatualizado (409) ou ausente em arquivo existente (422) viram ConflictError', async () => {
  const { gh, store } = novo();
  const v1 = await store.write([{ n: 1 }], null, 'm');
  gh.editarExternamente('data/itens.json', '[{"n":99}]');
  await assert.rejects(store.write([{ n: 2 }], v1, 'm'), ConflictError);
  await assert.rejects(store.write([{ n: 2 }], null, 'm'), ConflictError);
  assert.deepEqual((await store.read()).data, [{ n: 99 }]); // nada foi sobrescrito
});

test('github: cache evita requisições dentro do TTL, expira depois e é atualizado pela gravação', async () => {
  const t = { agora: 0 };
  const { gh, store } = novo({ cacheTtlMs: 1000, now: () => t.agora });
  await store.write([{ n: 1 }], null, 'm');
  const gets = () => gh.chamadas.filter((c) => c.metodo === 'GET' && c.caminho.includes('/contents/')).length;
  await store.read(); await store.read();
  assert.equal(gets(), 0, 'gravação já populou o cache');
  gh.editarExternamente('data/itens.json', '[{"n":5}]');
  assert.deepEqual((await store.read()).data, [{ n: 1 }]); // ainda dentro do TTL
  assert.deepEqual((await store.read({ fresco: true })).data, [{ n: 5 }]); // fresco ignora o cache
  t.agora = 5000;
  gh.editarExternamente('data/itens.json', '[{"n":7}]');
  assert.deepEqual((await store.read()).data, [{ n: 7 }]); // TTL expirou
});

test('github: leitura devolve cópia (alterar o resultado não corrompe o cache)', async () => {
  const { store } = novo({ cacheTtlMs: 60_000 });
  await store.write([{ n: 1 }], null, 'm');
  (await store.read()).data.push({ n: 666 });
  assert.deepEqual((await store.read()).data, [{ n: 1 }]);
});

test('github: arquivo grande (sem conteúdo na resposta) é relido em formato raw', async () => {
  const { gh, store } = novo({ grande: true });
  await store.write([{ n: 1 }], null, 'm');
  assert.deepEqual((await store.read()).data, [{ n: 1 }]);
  assert.ok(gh.chamadas.some((c) => c.accept?.includes('raw')));
});

test('github: JSON inválido no repositório falha sem sobrescrever; token ruim dá mensagem clara', async () => {
  const { gh, store } = novo();
  gh.editarExternamente('data/itens.json', '{ quebrado');
  await assert.rejects(store.read(), (e: Error) => e instanceof StorageError && /não é um JSON válido/.test(e.message));
  assert.equal(gh.texto('data/itens.json'), '{ quebrado');
  const ruim = novo({ token: 'token-errado' }).store;
  await assert.rejects(ruim.read(), (e: Error) => e instanceof StorageError && /GITHUB_TOKEN/.test(e.message) && !e.message.includes('token-errado'));
});

test('github: verificarAcesso confere repositório, permissão de escrita e branch', async () => {
  const ok = criarGithubFalso();
  await verificarAcessoGithub({ token: ok.token, owner: ok.owner, repo: ok.repo, branch: ok.branch, fetchImpl: ok.fetch });
  const semPush = criarGithubFalso({ semPush: true });
  await assert.rejects(verificarAcessoGithub({ token: semPush.token, owner: semPush.owner, repo: semPush.repo, branch: semPush.branch, fetchImpl: semPush.fetch }), /permissão de escrita/);
  await assert.rejects(verificarAcessoGithub({ token: ok.token, owner: ok.owner, repo: ok.repo, branch: 'nao-existe', fetchImpl: ok.fetch }), /não encontrou/);
  await assert.rejects(verificarAcessoGithub({ token: 'x', owner: ok.owner, repo: ok.repo, branch: ok.branch, fetchImpl: ok.fetch }), /GITHUB_TOKEN/);
});
