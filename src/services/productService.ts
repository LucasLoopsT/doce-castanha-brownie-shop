import { SEED_PRODUCTS } from "@/data/products";
import type { Product, ProductInput } from "@/data/types";

/**
 * Camada de dados dos produtos. Hoje usa localStorage; para integrar a API REST,
 * troque a implementação destas funções por chamadas fetch mantendo as assinaturas.
 */
const KEY = "dc:products:v1";

function read(): Product[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Product[];
  } catch {
    /* ignore */
  }
  return SEED_PRODUCTS;
}
function write(list: Product[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
}
const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const productService = {
  async list(): Promise<Product[]> {
    return read();
  },
  async create(input: ProductInput): Promise<Product> {
    const list = read();
    let id = slug(input.name) || "produto";
    while (list.some((p) => p.id === id)) id = `${id}-${list.length + 1}`;
    const product: Product = { ...input, id, gallery: input.gallery ?? [] };
    write([...list, product]);
    return product;
  },
  async update(id: string, input: ProductInput): Promise<Product> {
    const list = read();
    const prev = list.find((p) => p.id === id);
    if (!prev) throw new Error("Produto não encontrado");
    const next: Product = { ...prev, ...input, id, gallery: input.gallery ?? prev.gallery };
    write(list.map((p) => (p.id === id ? next : p)));
    return next;
  },
  async remove(id: string): Promise<void> {
    write(read().filter((p) => p.id !== id));
  },
};
