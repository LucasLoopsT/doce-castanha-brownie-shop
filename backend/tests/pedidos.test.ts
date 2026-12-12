import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarPedido } from '../src/services/pedidos';
import type { Produto } from '../src/resources/produtos';

const p = { id: 'a', name: 'Brownie', price: 12.9, status: 'disponivel' } as Produto;
const corpo = { cliente: { firstName: 'Ana', lastName: 'Silva', phone: '13999990000', method: 'entrega', payment: 'pix', street: 'Rua A', number: '1', district: 'Centro', city: 'santos' }, itens: [{ productId: 'a', quantity: 3 }] };

test('pedido usa preço do banco, soma a taxa e recusa item esgotado ou preço antigo', () => {
  assert.equal(montarPedido(corpo, [p]).total, 46.7);
  assert.throws(() => montarPedido(corpo, [{ ...p, status: 'esgotado' }]), /disponível/);
  assert.throws(() => montarPedido({ ...corpo, totalVisto: 10 }, [p]), /preços/);
});
