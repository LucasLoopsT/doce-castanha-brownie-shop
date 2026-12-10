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
  available: boolean;
}

export const produtos = defineResource<Produto>({
  nome: 'produtos',
  leitura: 'publica',
  schema: {
    name: { tipo: 'texto', max: 80, obrigatorio: true },
    description: { tipo: 'texto', max: 600, obrigatorio: true },
    price: { tipo: 'numero', min: 0.01, max: 100000, obrigatorio: true },
    category: { tipo: 'enum', valores: ['classicos', 'recheados', 'especiais', 'kits'], obrigatorio: true },
    image: { tipo: 'texto', max: 500, obrigatorio: true },
    gallery: { tipo: 'lista', maxItens: 5, maxTexto: 500 },
    available: { tipo: 'booleano', padrao: true },
  },
});
