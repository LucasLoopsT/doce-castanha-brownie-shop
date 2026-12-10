import { test } from 'node:test';
import assert from 'node:assert/strict';
import { produtos } from '../src/resources/produtos';
import { subirApp } from './helpers';

test('produtos: CRUD completo e protegido', async () => {
  const app = await subirApp({ resources: [produtos] });
  try {
    const token = await app.login();
    const req = (metodo: string, caminho: string, corpo?: unknown, auth = true) =>
      fetch(`${app.url}${caminho}`, {
        method: metodo,
        headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${token}` } : {}) },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    const novo = { name: 'Brownie', description: 'Muito chocolate', price: 12.9, category: 'classicos', image: 'https://x/y.jpg' };
    assert.equal((await req('POST', '/api/admin/produtos', novo, false)).status, 401);
    assert.equal((await req('POST', '/api/admin/produtos', { ...novo, price: 0 })).status, 400);
    const criado = await req('POST', '/api/admin/produtos', novo);
    assert.equal(criado.status, 201);
    const { id } = (await criado.json()) as { id: string };
    const editado = await req('PUT', `/api/admin/produtos/${id}`, { available: false });
    assert.equal(((await editado.json()) as { available: boolean }).available, false);
    assert.equal((await req('GET', `/api/produtos/${id}`, undefined, false)).status, 200);
    assert.equal((await req('DELETE', `/api/admin/produtos/${id}`)).status, 204);
    assert.equal((await req('GET', `/api/admin/produtos/${id}`)).status, 404);
  } finally {
    await app.fechar();
  }
});
