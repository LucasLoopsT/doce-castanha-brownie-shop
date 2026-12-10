import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ConfigError, loadConfig } from '../src/config/env';
import { SEGREDO, envDeTeste } from './helpers';

const base = envDeTeste('/tmp/x');
const falha = (env: NodeJS.ProcessEnv): string => {
  try { loadConfig(env); } catch (e) { assert.ok(e instanceof ConfigError); return e.message; }
  assert.fail('deveria ter falhado');
};

test('config: ambiente mínimo válido e valores padrão', () => {
  const c = loadConfig({ ...base, AUTH_ADMIN_EMAILS: ' Admin@Exemplo.com , outro@exemplo.com ' });
  assert.deepEqual(c.auth.adminEmails, ['admin@exemplo.com', 'outro@exemplo.com']);
  assert.equal(c.auth.codeTtlMs, 10 * 60_000);
  assert.equal(c.auth.maxAttempts, 5);
  assert.equal(c.auth.resendCooldownMs, 60_000);
  assert.equal(c.auth.jwtExpiresIn, '8h');
  assert.equal(c.storage.driver, 'file');
  assert.equal(c.mail.driver, 'console');
});

test('config: JWT_SECRET obrigatório, longo, não-exemplo; e nunca aparece na mensagem de erro', () => {
  assert.match(falha({ ...base, JWT_SECRET: '' }), /JWT_SECRET é obrigatório/);
  assert.match(falha({ ...base, JWT_SECRET: 'curto' }), /pelo menos 32/);
  assert.match(falha({ ...base, JWT_SECRET: 'troque-este-segredo-por-um-valor-aleatorio-longo' }), /valor de exemplo/);
  assert.ok(!falha({ ...base, JWT_SECRET: 'curto' }).includes('curto'));
});

test('config: AUTH_ADMIN_EMAILS é obrigatória e validada', () => {
  assert.match(falha({ ...base, AUTH_ADMIN_EMAILS: '' }), /AUTH_ADMIN_EMAILS é obrigatória/);
  assert.match(falha({ ...base, AUTH_ADMIN_EMAILS: 'ok@exemplo.com, naoeemail' }), /e-mail inválido: "naoeemail"/);
});

test('config: limites numéricos do código', () => {
  assert.match(falha({ ...base, AUTH_CODE_TTL_MIN: '0' }), /AUTH_CODE_TTL_MIN/);
  assert.match(falha({ ...base, AUTH_MAX_ATTEMPTS: '50' }), /AUTH_MAX_ATTEMPTS/);
  assert.equal(loadConfig({ ...base, AUTH_RESEND_COOLDOWN_SEC: '0' }).auth.resendCooldownMs, 0);
  assert.match(falha({ ...base, JWT_EXPIRES_IN: 'abc' }), /JWT_EXPIRES_IN/);
});

test('config: Resend exige chave e remetente', () => {
  assert.match(falha({ ...base, MAIL_DRIVER: 'resend' }), /RESEND_API_KEY é obrigatória/);
  assert.match(falha({ ...base, MAIL_DRIVER: 'resend', RESEND_API_KEY: 're_abc' }), /MAIL_FROM é obrigatório/);
  const c = loadConfig({ ...base, MAIL_DRIVER: '', RESEND_API_KEY: 're_abc', MAIL_FROM: 'App <a@b.com>' });
  assert.equal(c.mail.driver, 'resend'); // a chave liga o driver sozinha
  assert.match(falha({ ...base, MAIL_DRIVER: 'smtp' }), /MAIL_DRIVER/);
});

test('config: driver GitHub exige token e repositório no formato dono/repo', () => {
  assert.match(falha({ ...base, STORAGE_DRIVER: 'github' }), /GITHUB_TOKEN é obrigatório/);
  assert.match(falha({ ...base, STORAGE_DRIVER: 'github', GITHUB_TOKEN: 'github_pat_x' }), /GITHUB_REPO é obrigatório/);
  assert.match(falha({ ...base, STORAGE_DRIVER: '', GITHUB_TOKEN: 'github_pat_x', GITHUB_REPO: 'sem-barra' }), /GITHUB_REPO/);
  assert.match(falha({ ...base, STORAGE_DRIVER: '', GITHUB_TOKEN: 'github_pat_x', GITHUB_REPO: 'a/b', GITHUB_DATA_DIR: '../fora' }), /GITHUB_DATA_DIR/);
  const c = loadConfig({ ...base, STORAGE_DRIVER: '', GITHUB_TOKEN: 'github_pat_x', GITHUB_REPO: 'dono/dados', GITHUB_DATA_DIR: 'data/' });
  assert.equal(c.storage.driver, 'github'); // o token liga o driver sozinho
  assert.deepEqual(c.storage.github, { token: 'github_pat_x', owner: 'dono', repo: 'dados', branch: 'main', dir: 'data', cacheTtlMs: 15000 });
});

test('config: produção exige e-mail real, GitHub e CORS', () => {
  const prod = { ...base, NODE_ENV: 'production', CORS_ORIGINS: '' };
  const msg = falha(prod);
  assert.match(msg, /CORS_ORIGINS é obrigatória em produção/);
  assert.match(msg, /RESEND_API_KEY e MAIL_FROM/);
  assert.match(msg, /GITHUB_TOKEN e GITHUB_REPO/);
  const ok = loadConfig({
    ...base, NODE_ENV: 'production', CORS_ORIGINS: 'https://app.exemplo.com', MAIL_DRIVER: '', STORAGE_DRIVER: '',
    RESEND_API_KEY: 're_abc', MAIL_FROM: 'App <a@b.com>', GITHUB_TOKEN: 'github_pat_x', GITHUB_REPO: 'dono/dados',
  });
  assert.equal(ok.nodeEnv, 'production');
  assert.equal(ok.auth.jwtSecret, SEGREDO);
});

test('config: CORS recusa "*" e origens malformadas', () => {
  assert.match(falha({ ...base, CORS_ORIGINS: '*' }), /origem inválida/);
  assert.match(falha({ ...base, CORS_ORIGINS: 'localhost:3000' }), /origem inválida/);
});
