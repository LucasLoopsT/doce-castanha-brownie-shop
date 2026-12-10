import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateBySchema } from '../src/utils/validate';
import { HttpError } from '../src/utils/errors';
import { defineResource } from '../src/resources/define';
import { notas } from './helpers';

const S = notas.schema;
const e400 = (e: unknown) => e instanceof HttpError && e.status === 400;

test('validate: criação aplica padrões, apara textos e descarta id/extras', () => {
  const r = validateBySchema(S, { titulo: '  Olá  ', id: 'x', extra: 1 }, 'create');
  assert.deepEqual(r, { titulo: 'Olá', texto: '', fixada: false, etiquetas: [], prioridade: 0, preco: 0, estado: 'rascunho' });
});

test('validate: campo obrigatório ausente ou vazio, e detalhes por campo', () => {
  assert.throws(() => validateBySchema(S, {}, 'create'), (e) => e400(e) && JSON.stringify((e as HttpError).detalhes).includes('Campo obrigatório'));
  assert.throws(() => validateBySchema(S, { titulo: '   ' }, 'create'), e400);
});

test('validate: tipos e limites', () => {
  const ruins: Record<string, unknown>[] = [
    { titulo: 1 }, { titulo: 'x'.repeat(61) }, { titulo: 'a', fixada: 'sim' }, { titulo: 'a', prioridade: 1.5 }, { titulo: 'a', prioridade: 11 },
    { titulo: 'a', prioridade: -1 }, { titulo: 'a', preco: -0.5 }, { titulo: 'a', preco: NaN }, { titulo: 'a', preco: '3' },
    { titulo: 'a', estado: 'outro' }, { titulo: 'a', etiquetas: 'x' }, { titulo: 'a', etiquetas: [1] },
    { titulo: 'a', etiquetas: ['a', 'b', 'c', 'd'] }, { titulo: 'a', etiquetas: ['x'.repeat(21)] },
  ];
  for (const corpo of ruins) assert.throws(() => validateBySchema(S, corpo, 'create'), e400, JSON.stringify(corpo));
  for (const corpo of [null, [], 'texto', 5, undefined]) assert.throws(() => validateBySchema(S, corpo, 'create'), e400);
});

test('validate: listas são aparadas, sem vazios nem repetidos; números decimais aceitos', () => {
  const r = validateBySchema(S, { titulo: 'a', etiquetas: [' x ', '', 'x', 'y'], preco: 9.9, fixada: true, estado: 'ativa' }, 'create');
  assert.deepEqual([r.etiquetas, r.preco, r.fixada, r.estado], [['x', 'y'], 9.9, true, 'ativa']);
});

test('validate: atualização é parcial, não pode ser vazia e não esvazia obrigatório', () => {
  assert.deepEqual(validateBySchema(S, { prioridade: 3, id: 'x' }, 'update'), { prioridade: 3 });
  assert.throws(() => validateBySchema(S, {}, 'update'), e400);
  assert.throws(() => validateBySchema(S, { desconhecido: 1 }, 'update'), e400);
  assert.throws(() => validateBySchema(S, { titulo: '' }, 'update'), e400);
  assert.deepEqual(validateBySchema(S, { texto: '' }, 'update'), { texto: '' }); // opcional pode ficar vazio
});

test('defineResource: recusa nomes inválidos e reservados', () => {
  const schema = { valor: { tipo: 'texto', max: 5 } } as const;
  for (const nome of ['Auth', 'com espaço', '1abc', 'auth', 'admin', 'health', '']) {
    assert.throws(() => defineResource<{ id: string; valor: string }>({ nome, leitura: 'admin', schema }), Error, nome);
  }
  assert.equal(defineResource<{ id: string; valor: string }>({ nome: 'ok-1', leitura: 'admin', schema }).nome, 'ok-1');
});
