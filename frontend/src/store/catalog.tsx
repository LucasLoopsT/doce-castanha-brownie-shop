import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { fetchCatalog, type Catalog } from "@/services/catalogService";

const KEY = "dc:catalog:v1";
// Padrão seguro: loja fechada até o catálogo responder.
const EMPTY: Catalog = { loja: { isOpen: false, theme: "padrao" }, produtos: [] };
interface Ctx { catalog: Catalog; ready: boolean; refresh: () => Promise<void> }
const CatalogContext = createContext<Ctx | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const last = useRef(0);

  const refresh = useCallback(async () => {
    last.current = Date.now();
    try {
      const c = await fetchCatalog();
      setCatalog(c);
      localStorage.setItem(KEY, JSON.stringify(c));
    } catch { /* mantém o que já está na tela */ }
    setReady(true);
  }, []);

  useEffect(() => {
    // Mostra na hora o último catálogo visto e atualiza em seguida.
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) { setCatalog(JSON.parse(saved) as Catalog); setReady(true); }
    } catch { /* sem cache */ }
    void refresh();
    const timer = setInterval(() => void refresh(), 5 * 60_000);
    const onFocus = () => { if (Date.now() - last.current > 60_000) void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [refresh]);

  useEffect(() => { document.documentElement.dataset["theme"] = catalog.loja.theme; }, [catalog.loja.theme]);

  return <CatalogContext.Provider value={{ catalog, ready, refresh }}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const c = useContext(CatalogContext);
  if (!c) throw new Error("useCatalog fora do CatalogProvider");
  return c;
}
