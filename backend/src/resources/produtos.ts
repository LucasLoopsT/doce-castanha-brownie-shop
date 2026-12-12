import { defineResource } from './define';

/** Mesmos nomes de campo do tipo `Product` do frontend (src/data/types.ts). */
export interface Produto {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'classicos' | 'recheados' | 'especiais' | 'kits';
  image: string;
  gallery: string[];
  status: 'disponivel' | 'esgotado' | 'rascunho';
}

/** Registros antigos tinham `available` em vez de `status`. */
export function normalizar(p: Produto): Produto {
  const { available, ...resto } = p as Produto & { available?: boolean };
  return { ...resto, status: p.status ?? (available === false ? 'esgotado' : 'disponivel') };
}

export const produtos = defineResource<Produto>({
  nome: 'produtos',
  leitura: 'admin', // o público só lê o catálogo, que não tem rascunhos
  paraApi: normalizar,
  schema: {
    name: { tipo: 'texto', max: 80, obrigatorio: true },
    description: { tipo: 'texto', max: 600, obrigatorio: true },
    price: { tipo: 'numero', min: 0.01, max: 100000, obrigatorio: true },
    category: { tipo: 'enum', valores: ['classicos', 'recheados', 'especiais', 'kits'], obrigatorio: true },
    image: { tipo: 'texto', max: 500, obrigatorio: true },
    gallery: { tipo: 'lista', maxItens: 5, maxTexto: 500 },
    status: { tipo: 'enum', valores: ['disponivel', 'esgotado', 'rascunho'], padrao: 'rascunho' },
  },
});
