export type Category = "classicos" | "recheados" | "especiais" | "kits";

export type ProductStatus = "disponivel" | "esgotado" | "rascunho";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  image: string;
  gallery: string[];
  status: ProductStatus;
}

export type ProductInput = Omit<Product, "id" | "gallery"> & { gallery?: string[] };

export interface CartItem {
  productId: string;
  quantity: number;
}
