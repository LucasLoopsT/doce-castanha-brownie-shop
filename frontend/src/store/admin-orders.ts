import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { OrderStatus } from "@/data/orderStatus";

export type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
export interface AdminOrderItem { productId: string; name: string; unitPrice: number; quantity: number; total: number }
export interface OrderAddress { cep: string; street: string; number: string; complement: string; district: string; city: string; otherCity: string; reference: string }

/** Pedidos do painel: carga inicial + tempo real, com revalidação periódica de reserva. */
export function useAdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    const { data, error: err } = await supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(1000);
    if (err) setError(true);
    else { setOrders(data); setError(false); }
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
    let t: ReturnType<typeof setTimeout> | undefined;
    const debounced = () => { clearTimeout(t); t = setTimeout(() => void refresh(), 300); };
    const channel = supabase
      .channel(`admin-orders-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, debounced)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, debounced)
      .subscribe();
    const poll = setInterval(() => void refresh(), 30_000);
    return () => { clearTimeout(t); clearInterval(poll); void supabase.removeChannel(channel); };
  }, [refresh]);

  const setStatus = async (id: string, status: OrderStatus) => {
    const { error: err } = await supabase.from("orders").update({ status }).eq("id", id);
    if (err) throw err;
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  return { orders, ready, error, refresh, setStatus };
}
