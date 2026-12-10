import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartItem, Product } from "@/data/types";
import { useProducts } from "./products";
import { useStoreSettings } from "./settings";

const KEY = "dc:cart:v1";

export interface CartLine { product: Product; quantity: number; total: number }
interface Ctx {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (id: string, qty: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
}
const CartContext = createContext<Ctx | null>(null);

export function addToItems(items: CartItem[], id: string, qty: number): CartItem[] {
  const found = items.find((i) => i.productId === id);
  if (found) return items.map((i) => (i.productId === id ? { ...i, quantity: i.quantity + qty } : i));
  return [...items, { productId: id, quantity: qty }];
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useProducts();
  const { isOpen } = useStoreSettings();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const lines = useMemo(
    () =>
      items.flatMap((i) => {
        const product = products.find((p) => p.id === i.productId);
        return product ? [{ product, quantity: i.quantity, total: product.price * i.quantity }] : [];
      }),
    [items, products],
  );

  const value: Ctx = {
    lines,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal: lines.reduce((s, l) => s + l.total, 0),
    add: (id, qty) => isOpen && setItems((p) => addToItems(p, id, qty)),
    setQty: (id, qty) =>
      setItems((p) => (qty <= 0 ? p.filter((i) => i.productId !== id) : p.map((i) => (i.productId === id ? { ...i, quantity: qty } : i)))),
    remove: (id) => setItems((p) => p.filter((i) => i.productId !== id)),
    clear: () => setItems([]),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart fora do CartProvider");
  return c;
}
