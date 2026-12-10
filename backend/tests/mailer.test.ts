import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConsoleMailer, createResendMailer, montarEmailDeCodigo } from '../src/services/mailer';
import { MailError } from '../src/utils/errors';

const email = montarEmailDeCodigo({ para: 'a@b.com', appName: 'Meu <App>', codigo: '123456', ttlMin: 10 });

test('resend: faz POST em /emails com Bearer, remetente, destinatário e conteúdo', async () => {
  const chamadas: { url: string; init: RequestInit }[] = [];
  const m = createResendMailer({
    apiKey: 're_chave', from: 'App <nao-responda@x.com>',
    fetchImpl: (async (url: string, init: RequestInit) => { chamadas.push({ url, init }); return new Response('{"id":"1"}', { status: 200 }); }) as unknown as typeof fetch,
  });
  await m.enviar(email);
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0].url, 'https://api.resend.com/emails');
  assert.equal(chamadas[0].init.method, 'POST');
  const h = chamadas[0].init.headers as Record<string, string>;
  assert.equal(h.Authorization, 'Bearer re_chave');
  assert.equal(h['Content-Type'], 'application/json');
  const corpo = JSON.parse(String(chamadas[0].init.body));
  assert.deepEqual(corpo.to, ['a@b.com']);
  assert.equal(corpo.from, 'App <nao-responda@x.com>');
  assert.ok(corpo.subject.includes('123456') && corpo.text.includes('123456') && corpo.html.includes('123456'));
});

test('resend: resposta de erro e falha de rede viram MailError (sem expor a chave)', async () => {
  const erro = createResendMailer({
    apiKey: 're_segredo', from: 'x',
    fetchImpl: (async () => new Response('{"message":"domain not verified"}', { status: 403 })) as unknown as typeof fetch,
  });
  await assert.rejects(erro.enviar(email), (e: Error) => e instanceof MailError && /403: domain not verified/.test(e.message) && !e.message.includes('re_segredo'));
  const rede = createResendMailer({ apiKey: 'k', from: 'x', fetchImpl: (async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch });
  await assert.rejects(rede.enviar(email), (e: Error) => e instanceof MailError);
});

test('e-mail do código: HTML escapa o nome do app e o texto traz validade', () => {
  assert.ok(email.html.includes('Meu &lt;App&gt;'));
  assert.ok(!email.html.includes('<App>'));
  assert.ok(email.text.includes('10 minutos'));
});

test('console: imprime o e-mail em vez de enviar', async () => {
  const linhas: string[] = [];
  await createConsoleMailer((l) => linhas.push(l)).enviar(email);
  assert.ok(linhas[0].includes('a@b.com') && linhas[0].includes('123456'));
});
