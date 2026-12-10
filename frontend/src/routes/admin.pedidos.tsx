import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { OrderDetailSheet } from "@/components/admin/OrderDetailSheet";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { brandButton } from "@/components/brand/BrandButton";
import { fieldClass } from "@/components/brand/Field";
import { countOrders, OPEN_STATUSES, ORDER_STATUSES } from "@/data/orderStatus";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";
import { useAdminOrders } from "@/store/admin-orders";

export const Route = createFileRoute("/admin/pedidos")({
  validateSearch: (s: Record<string, unknown>): { status?: string; periodo?: string } => {
    const out: { status?: string; periodo?: string } = {};
    if (typeof s["status"] === "string" && s["status"]) out.status = s["status"];
    if (typeof s["periodo"] === "string" && s["periodo"]) out.periodo = s["periodo"];
    return out;
  },
  head: () => ({ meta: [{ title: "Pedidos — Painel Doce Castanha" }, { name: "description", content: "Acompanhe os pedidos." }, { property: "og:title", content: "Pedidos — Painel" }, { property: "og:description", content: "Acompanhe os pedidos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminOrders,
});

const PERIODS = [
  { value: "", label: "Todo o período" },
  { value: "hoje", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
];
function since(p: string | undefined): number {
  const now = new Date();
  if (p === "hoje") return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (p === "7d") return now.getTime() - 7 * 864e5;
  if (p === "30d") return now.getTime() - 30 * 864e5;
  return 0;
}

function AdminOrders() {
  const { status, periodo } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { orders, ready, error, refresh, setStatus } = useAdminOrders();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const inPeriod = useMemo(() => { const t = since(periodo); return orders.filter((o) => new Date(o.created_at).getTime() >= t); }, [orders, periodo]);
  const stats = countOrders(inPeriod);
  const list = inPeriod.filter((o) => !status || (status === "aberto" ? (OPEN_STATUSES as string[]).includes(o.status) : o.status === status));

  const setFilter = (next: { status?: string; periodo?: string }) =>
    navigate({ to: ".", search: (prev) => { const m = { ...prev, ...next }; const out: { status?: string; periodo?: string } = {}; if (m.status) out.status = m.status; if (m.periodo) out.periodo = m.periodo; return out; }, replace: true });

  const cards = [
    { label: "Pedidos recebidos", value: stats.total, filter: "", tone: "bg-white text-primary" },
    { label: "Em aberto", value: stats.open, filter: "aberto", tone: "bg-secondary text-secondary-foreground" },
    { label: "Finalizados", value: stats.done, filter: "concluido", tone: "bg-primary text-primary-foreground" },
    { label: "Cancelados", value: stats.canceled, filter: "cancelado", tone: "bg-background text-destructive" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <p className="font-display text-xs uppercase text-secondary">Atendimento</p>
          <h1 className="text-4xl uppercase text-primary sm:text-5xl">Pedidos</h1>
        </div>
        <button type="button" onClick={() => void refresh()} className={brandButton({ variant: "cream", size: "sm" })}><RefreshCw className="h-4 w-4" /> Atualizar</button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <button key={c.label} type="button" onClick={() => setFilter({ status: c.filter })} aria-pressed={(status ?? "") === c.filter}
            className={cn("border-2 border-primary p-4 text-left shadow-block transition-transform hover:-translate-y-0.5", c.tone, (status ?? "") === c.filter && "ring-2 ring-secondary ring-offset-2")}>
            <p className="font-display text-4xl">{ready ? c.value : "–"}</p>
            <p className="mt-1 text-xs uppercase tracking-wide">{c.label}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="w-full sm:w-60"><span className="sr-only">Status</span>
          <select className={fieldClass} value={status ?? ""} onChange={(e) => setFilter({ status: e.target.value })}>
            <option value="">Todos os status</option>
            <option value="aberto">Em aberto</option>
            {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
        <label className="w-full sm:w-60"><span className="sr-only">Período</span>
          <select className={fieldClass} value={periodo ?? ""} onChange={(e) => setFilter({ periodo: e.target.value })}>
            {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </label>
      </div>

      {error && <p role="alert" className="border-2 border-destructive bg-white p-3 text-sm font-bold text-destructive">Não foi possível carregar os pedidos. Tentando novamente…</p>}

      {ready && list.length === 0 ? (
        <p className="border-2 border-dashed border-primary bg-white p-8 text-center text-primary">{orders.length ? "Nenhum pedido com esses filtros." : "Nenhum pedido recebido ainda."}</p>
      ) : (
        <div className="overflow-x-auto border-2 border-primary bg-white">
          <table className="w-full min-w-[720px] text-left text-sm text-primary">
            <thead className="bg-primary text-primary-foreground">
              <tr className="font-display text-xs uppercase">
                <th className="px-3 py-2">Pedido</th><th className="px-3 py-2">Cliente</th><th className="px-3 py-2">Data</th><th className="px-3 py-2">Itens</th><th className="px-3 py-2">Total</th><th className="px-3 py-2">Tipo</th><th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id} onClick={() => setSelectedId(o.id)} className="cursor-pointer border-t border-primary/30 hover:bg-muted">
                  <td className="px-3 py-2.5"><button type="button" className="font-display hover:underline" onClick={(e) => { e.stopPropagation(); setSelectedId(o.id); }}>#{o.code}</button></td>
                  <td className="px-3 py-2.5">{o.first_name} {o.last_name}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{new Date(o.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td className="px-3 py-2.5">{o.item_count}</td>
                  <td className="px-3 py-2.5 font-bold">{formatPrice(Number(o.total))}{o.delivery_fee === null && o.method === "entrega" ? " + frete" : ""}</td>
                  <td className="px-3 py-2.5">{o.method === "entrega" ? "Entrega" : "Retirada"}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">A lista se atualiza sozinha quando chegam pedidos novos.</p>

      <OrderDetailSheet order={selected} onClose={() => setSelectedId(null)} onStatus={setStatus} />
    </div>
  );
}
