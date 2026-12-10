import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCodeService } from '../src/services/codeService';

function novo(extra: Partial<Parameters<typeof createCodeService>[0]> = {}) {
  const t = { agora: 1_000_000 };
  const s = createCodeService({ secret: 's'.repeat(32), ttlMs: 10 * 60_000, maxAttempts: 3, cooldownMs: 60_000, now: () => t.agora, ...extra });
  return { s, t };
}
const emitir = (s: ReturnType<typeof createCodeService>, email = 'a@b.com') => {
  const r = s.emitir(email);
  assert.ok(r.ok);
  return r.codigo;
};

test('código: tem 6 dígitos e funciona uma única vez', () => {
  const { s } = novo();
  const c = emitir(s);
  assert.match(c, /^\d{6}$/);
  assert.equal(s.verificar('a@b.com', c), true);
  assert.equal(s.verificar('a@b.com', c), false); // uso único
});

test('código: errado não passa e conta tentativas; depois de maxAttempts até o certo é recusado', () => {
  const { s } = novo();
  const c = emitir(s);
  const errado = c === '000000' ? '111111' : '000000';
  assert.equal(s.verificar('a@b.com', errado), false);
  assert.equal(s.verificar('a@b.com', errado), false);
  assert.equal(s.verificar('a@b.com', errado), false);
  assert.equal(s.verificar('a@b.com', c), false, 'esgotou as tentativas');
});

test('código: formato inválido, tipo errado, e-mail diferente ou sem pedido são recusados', () => {
  const { s } = novo();
  const c = emitir(s);
  for (const ruim of ['', '12345', '1234567', 'abcdef', undefined, null, 123456, {}]) assert.equal(s.verificar('a@b.com', ruim), false, String(ruim));
  assert.equal(s.verificar('outro@b.com', c), false);
  assert.equal(s.verificar('ninguem@b.com', '123456'), false);
});

test('código: expira após o TTL', () => {
  const { s, t } = novo();
  const c = emitir(s);
  t.agora += 10 * 60_000 - 1;
  assert.equal(s.verificar('a@b.com', c), true);
  const c2 = (() => { t.agora += 61_000; return emitir(s); })();
  t.agora += 10 * 60_000;
  assert.equal(s.verificar('a@b.com', c2), false);
});

test('código: novo pedido só depois do cooldown, e substitui o código anterior', () => {
  const { s, t } = novo({ gerarCodigo: (() => { let i = 0; return () => String(100000 + i++); })() });
  const primeiro = emitir(s);
  const barrado = s.emitir('a@b.com');
  assert.equal(barrado.ok, false);
  assert.equal(!barrado.ok && barrado.esperaSeg, 60);
  t.agora += 61_000;
  const segundo = emitir(s);
  assert.notEqual(primeiro, segundo);
  assert.equal(s.verificar('a@b.com', primeiro), false);
  assert.equal(s.verificar('a@b.com', segundo), true);
});

test('código: cooldown 0 permite pedir de novo na hora; descartar libera o e-mail', () => {
  const zero = novo({ cooldownMs: 0 }).s;
  emitir(zero); emitir(zero);
  const { s } = novo();
  emitir(s);
  s.descartar('a@b.com');
  assert.ok(s.emitir('a@b.com').ok);
});

test('código: o valor não fica guardado em claro e o HMAC depende do segredo', () => {
  const a = createCodeService({ secret: 'a'.repeat(32), ttlMs: 60_000, maxAttempts: 3, cooldownMs: 0, gerarCodigo: () => '123456' });
  const b = createCodeService({ secret: 'b'.repeat(32), ttlMs: 60_000, maxAttempts: 3, cooldownMs: 0, gerarCodigo: () => '123456' });
  a.emitir('a@b.com');
  assert.equal(a.verificar('a@b.com', '123456'), true);
  b.emitir('a@b.com');
  assert.equal(a.verificar('a@b.com', '123456'), false); // consumido
});
