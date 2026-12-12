import { useCatalog } from "./catalog";

export function useProducts() {
  const { catalog, ready } = useCatalog();
  return { products: catalog.produtos, ready };
}
