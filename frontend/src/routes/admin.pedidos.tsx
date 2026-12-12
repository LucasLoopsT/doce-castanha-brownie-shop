import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/data/order";
import { ORDER_STATUSES } from "@/data/orderStatus";
import { formatPrice } from "@/data/products";
import { chamar } from "@/lib/auth-client";
import { buildOwnerMessage } from "@/services/orderService";

export const Route = createFileRoute("/admin/pedidos")({ component: AdminOrders });

const page = (offset: number) => chamar<Order[]>(`/api/admin/pedidos?offset=${offset}`, {}, true);

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);

  /** Atualiza os mais recentes sem perder o histórico já carregado. */
  const refresh = useCallback(() => {
    page(0).then((fresh) => {
      setOrders((old) => [...fresh, ...old.filter((o) => !fresh.some((f) => f.id === o.id))]);
      if (fresh.length === 100) setMore(true);
      setError("");
    }, (e: Error) => setError(e.message));
  }, []);
  useEffect(() => { refresh(); const t = setInterval(refresh, 15_000); return () => clearInterval(t); }, [refresh]);

  const older = async () => {
    const next = await page(orders.length);
    setOrders((old) => [...old, ...next.filter((n) => !old.some((o) => o.id === n.id))]);
    setMore(next.length === 100);
  };
  const change = async (id: string, status: string) => {
    try {
      const updated = await chamar<Order>(`/api/admin/pedidos/${id}`, { method: "PUT", body: JSON.stringify({ status }) }, true);
      setOrders((l) => l.map((o) => (o.id === id ? updated : o)));
      toast.success("Status atualizado");
    } catch (e) { toast.error((e as Error).message); }
  };

  const list = orders.filter((o) => !filter || o.status === filter);
  const sold = orders.filter((o) => o.status === "concluido").reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-4 text-primary">
      <h1 className="text-3xl uppercase">Pedidos</h1>
      <p className="text-sm">{orders.length} carregados · vendas concluídas: <strong>{formatPrice(sold)}</strong></p>
      <select aria-label="Filtrar por status" className="border-2 border-primary bg-white p-2" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">Todos os status</option>
        {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
      {list.map((o) => (
        <details key={o.id} className="border-2 border-primary bg-white p-4">
          <summary className="cursor-pointer font-bold">#{o.numero} · {o.customer.firstName} {o.customer.lastName} · {formatPrice(o.total)} · {ORDER_STATUSES.find((s) => s.value === o.status)?.label} · {new Date(o.createdAt).toLocaleString("pt-BR")}</summary>
          <pre className="my-3 whitespace-pre-wrap font-sans text-sm">{buildOwnerMessage(o).replaceAll("*", "")}</pre>
          <label className="text-sm font-bold">Status{" "}
            <select className="border-2 border-primary bg-white p-2" value={o.status} onChange={(e) => void change(o.id, e.target.value)}>
              {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
        </details>
      ))}
      {more && <button type="button" className="underline" onClick={() => void older()}>Carregar mais antigos</button>}
    </div>
  );
}
