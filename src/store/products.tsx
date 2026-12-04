import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { SEED_PRODUCTS } from "@/data/products";
import type { Product, ProductInput } from "@/data/types";
import { productService } from "@/services/productService";

interface Ctx {
  products: Product[];
  ready: boolean;
  create: (i: ProductInput) => Promise<Product>;
  update: (id: string, i: ProductInput) => Promise<Product>;
  remove: (id: string) => Promise<void>;
}
const ProductsContext = createContext<Ctx | null>(null);

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [ready, setReady] = useState(false);
  const refresh = useCallback(async () => setProducts(await productService.list()), []);
  useEffect(() => {
    void refresh().then(() => setReady(true));
  }, [refresh]);

  const value: Ctx = {
    products,
    ready,
    create: async (i) => { const p = await productService.create(i); await refresh(); return p; },
    update: async (id, i) => { const p = await productService.update(id, i); await refresh(); return p; },
    remove: async (id) => { await productService.remove(id); await refresh(); },
  };
  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const c = useContext(ProductsContext);
  if (!c) throw new Error("useProducts fora do ProductsProvider");
  return c;
}
