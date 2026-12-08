import { Loader2, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { brandButton } from "@/components/brand/BrandButton";
import { cityLabel } from "@/data/delivery";
import { ORDER_STATUSES, type OrderStatus } from "@/data/orderStatus";
import { PAYMENT_LABELS } from "@/data/order";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";
import { feeLabel } from "@/services/orderService";
import type { AdminOrderItem, OrderAddress, OrderRow } from "@/store/admin-orders";
import { StatusBadge } from "./StatusBadge";

export function OrderDetailSheet({ order, onClose, onStatus }: { order: OrderRow | null; onClose: () => void; onStatus: (id: string, s: OrderStatus) => Promise<void> }) {
  const [saving, setSaving] = useState<string | null>(null);
  const items = (order?.items ?? []) as unknown as AdminOrderItem[];
  const addr = order?.address as unknown as OrderAddress | null;
  const phoneDigits = order ? order.phone.replace(/\D/g, "") : "";

  const change = async (s: OrderStatus) => {
    if (!order || s === order.status) return;
    setSaving(s);
    try { await onStatus(order.id, s); toast.success("Status atualizado"); }
    catch { toast.error("Não foi possível atualizar o status"); }
    setSaving(null);
  };

  return (
    <Sheet open={!!order} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto border-l-2 border-primary bg-background sm:max-w-lg">
        {order && (
          <div className="space-y-6 pb-8">
            <div>
              <SheetTitle className="font-display text-2xl uppercase text-primary">Pedido #{order.code}</SheetTitle>
              <SheetDescription>{new Date(order.created_at).toLocaleString("pt-BR")}</SheetDescription>
              <div className="mt-2"><StatusBadge status={order.status} /></div>
            </div>

            <section>
              <h3 className="font-display text-xs uppercase text-secondary">Atualizar status</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {ORDER_STATUSES.map((s) => (
                  <button key={s.value} type="button" disabled={!!saving} onClick={() => void change(s.value)} aria-pressed={order.status === s.value}
                    className={cn("flex items-center justify-center gap-1 border-2 border-primary px-2 py-2 text-xs font-bold uppercase", order.status === s.value ? "bg-primary text-primary-foreground" : "bg-white text-primary hover:bg-muted")}>
                    {saving === s.value && <Loader2 className="h-3 w-3 animate-spin" />}{s.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="border-2 border-primary bg-white p-4 text-sm text-primary">
              <h3 className="font-display text-xs uppercase text-secondary">Cliente</h3>
              <p className="mt-1 font-bold">{order.first_name} {order.last_name}</p>
              <p>{order.phone}</p>
              {phoneDigits && <a href={`https://wa.me/55${phoneDigits}`} target="_blank" rel="noopener noreferrer" className={brandButton({ variant: "cream", size: "sm", className: "mt-3" })}><MessageCircle className="h-4 w-4" /> Conversar no WhatsApp</a>}
            </section>

            <section className="border-2 border-primary bg-white p-4 text-sm text-primary">
              <h3 className="font-display text-xs uppercase text-secondary">{order.method === "entrega" ? "Entrega" : "Retirada"}</h3>
              {order.method === "entrega" && addr ? (
                <p className="mt-1">{addr.street}, {addr.number}{addr.complement ? `, ${addr.complement}` : ""} — {addr.district}, {addr.city === "outra" ? addr.otherCity : cityLabel(addr.city)} · CEP {addr.cep}{addr.reference && <><br />Ref.: {addr.reference}</>}</p>
              ) : <p className="mt-1">Cliente vai retirar.</p>}
            </section>

            <section className="border-2 border-primary bg-white p-4 text-sm text-primary">
              <h3 className="font-display text-xs uppercase text-secondary">Produtos</h3>
              <ul className="mt-2 space-y-1">
                {items.map((i) => (
                  <li key={i.productId} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><span>{i.quantity}× {i.name} <span className="text-muted-foreground">({formatPrice(Number(i.unitPrice))})</span></span><span>{formatPrice(Number(i.total))}</span></li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 border-t-2 border-primary pt-3">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(Number(order.subtotal))}</dd></div>
                <div className="flex justify-between"><dt>Entrega</dt><dd>{feeLabel(order.delivery_fee === null ? null : Number(order.delivery_fee))}</dd></div>
                <div className="flex justify-between font-display text-lg"><dt>Total</dt><dd>{formatPrice(Number(order.total))}</dd></div>
              </dl>
            </section>

            <section className="border-2 border-primary bg-white p-4 text-sm text-primary">
              <h3 className="font-display text-xs uppercase text-secondary">Pagamento</h3>
              <p className="mt-1">{PAYMENT_LABELS[order.payment as keyof typeof PAYMENT_LABELS] ?? order.payment}{order.change_for ? ` — troco para ${formatPrice(Number(order.change_for))}` : ""}</p>
              {order.notes && <><h3 className="mt-3 font-display text-xs uppercase text-secondary">Observações</h3><p className="mt-1 whitespace-pre-line">{order.notes}</p></>}
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
