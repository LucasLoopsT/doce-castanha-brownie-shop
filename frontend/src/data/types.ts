export type Category = "classicos" | "recheados" | "especiais" | "kits";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  image: string;
  gallery: string[];
  available: boolean;
}

export type ProductInput = Omit<Product, "id" | "gallery"> & { gallery?: string[] };

export interface CartItem {
  productId: string;
  quantity: number;
}
