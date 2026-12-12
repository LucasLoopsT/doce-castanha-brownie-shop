import { useCatalog } from "./catalog";

export function useStoreSettings() {
  const { catalog, ready } = useCatalog();
  return { ...catalog.loja, ready };
}
