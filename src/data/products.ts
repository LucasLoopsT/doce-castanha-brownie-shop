import type { Category, Product } from "./types";
import embalagens from "@/assets/embalagens.png.asset.json";

// Fotos temporárias (Unsplash) — substituir pelos assets oficiais da marca.
const u = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=80`;
export const PHOTOS = {
  a: u("1606313564200-e75d5e30476c"),
  b: u("1564355808539-22fda35bed7e"),
  c: u("1515037893149-de7f840978e2"),
  d: u("1612203985729-70726954388c"),
  e: u("1611329857570-f02f340e7378"),
  f: u("1624353365286-3f8d62daad51"),
  g: u("1583743089695-4b816a340f82"),
  pack: embalagens.url,
};

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "classicos", label: "Clássicos" },
  { value: "recheados", label: "Recheados" },
  { value: "especiais", label: "Especiais" },
  { value: "kits", label: "Kits" },
];

export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

export const SEED_PRODUCTS: Product[] = [
  { id: "tradicional", name: "Brownie Tradicional", description: "O clássico da casa: chocolate meio amargo, casquinha crocante e miolo molhadinho. Feito em pequenas fornadas.", price: 12, category: "classicos", image: PHOTOS.a, gallery: [PHOTOS.pack, PHOTOS.b], available: true },
  { id: "castanha", name: "Brownie de Castanha", description: "Nossa assinatura. Pedaços generosos de castanha-do-pará tostada em cada mordida.", price: 14, category: "classicos", image: PHOTOS.b, gallery: [PHOTOS.pack, PHOTOS.a], available: true },
  { id: "doce-de-leite", name: "Recheado Doce de Leite", description: "Camada cremosa de doce de leite artesanal entre duas fatias de brownie.", price: 16, category: "recheados", image: PHOTOS.c, gallery: [PHOTOS.pack, PHOTOS.d], available: true },
  { id: "ninho-nutella", name: "Recheado Ninho & Avelã", description: "Creme de leite em pó com creme de avelã. Para quem não tem medo de doce.", price: 17, category: "recheados", image: PHOTOS.d, gallery: [PHOTOS.pack, PHOTOS.c], available: false },
  { id: "kickflip", name: "Kickflip Caramelo Salgado", description: "Edição especial com caramelo salgado e flor de sal. Manobra arriscada, aterrissagem perfeita.", price: 18, category: "especiais", image: PHOTOS.e, gallery: [PHOTOS.pack, PHOTOS.f], available: true },
  { id: "blondie", name: "Blondie Chocolate Branco", description: "O primo claro do brownie: chocolate branco, baunilha e um toque de limão.", price: 15, category: "especiais", image: PHOTOS.f, gallery: [PHOTOS.pack, PHOTOS.e], available: true },
  { id: "kit-session", name: "Kit Session (6 un.)", description: "Seis brownies sortidos embalados individualmente. Ideal pra dividir com a crew.", price: 75, category: "kits", image: PHOTOS.pack, gallery: [PHOTOS.a, PHOTOS.b], available: true },
  { id: "kit-mini", name: "Kit Mini Rampa (12 mini)", description: "Doze mini brownies dos sabores clássicos. Pra presentear ou pra você mesmo.", price: 68, category: "kits", image: PHOTOS.g, gallery: [PHOTOS.pack, PHOTOS.a], available: true },
];

export const formatPrice = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
