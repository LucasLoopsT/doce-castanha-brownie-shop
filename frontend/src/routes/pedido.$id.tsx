import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { brandButton } from "@/components/brand/BrandButton";
import { Mascot } from "@/components/brand/Logo";
import { StoreLayout } from "@/components/store/StoreLayout";
import type { Order } from "@/data/order";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";
import { feeLabel, getOrder, trackingLink } from "@/services/orderService";

export const Route = createFileRoute("/pedido/$id")({
  head: () => ({
    meta: [
      { title: "Pedido recebido — Doce Castanha" },
      { name: "description", content: "Seu pedido foi recebido pela Doce Castanha." },
      { property: "og:title", content: "Pedido recebido — Doce Castanha" },
      { property: "og:description", content: "Seu pedido foi recebido pela Doce Castanha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderConfirmed,
});

function OrderConfirmed() {
  const { id } = Route.useParams();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  useEffect(() => setOrder(getOrder(id) ?? null), [id]);

  return (
    <StoreLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-20">
        {order === undefined ? <p className="text-center text-muted-foreground">Carregando…</p> : order === null ? (
          <div className="text-center">
            <h1 className="text-4xl uppercase text-primary">Pedido não encontrado</h1>
            <Link to="/" className={cn(brandButton(), "mt-8")}>Voltar à loja</Link>
          </div>
        ) : (
          <div className="border-2 border-primary bg-white p-6 shadow-block-brown sm:p-10">
            <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 bg-primary px-3 py-1 font-display text-xs uppercase text-primary-foreground"><CheckCircle2 className="h-4 w-4" /> Pedido recebido</span>
                <h1 className="mt-4 text-4xl uppercase text-primary sm:text-5xl">Obrigado, {order.customer.firstName}!</h1>
                <p className="mt-3 text-muted-foreground">Recebemos seu pedido <strong className="text-primary">#{order.id}</strong>. A Doce Castanha já foi avisada e vai falar com você pelo WhatsApp para confirmar os detalhes{order.customer.method === "entrega" ? " da entrega" : " da retirada"}.</p>
              </div>
              <Mascot className="mx-auto h-28 w-28" />
            </div>
            <div className="checker-sm my-8 h-3.5" aria-hidden />
            <ul className="space-y-2 text-sm text-primary">
              {order.items.map((i) => (
                <li key={i.productId} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><span>{i.quantity}× {i.name}</span><span>{formatPrice(i.total)}</span></li>
              ))}
              <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 pt-2 text-muted-foreground"><span>Entrega</span><span>{feeLabel(order.deliveryFee)}</span></li>
            </ul>
            <div className="mt-4 flex items-end justify-between border-t-2 border-primary pt-4">
              <span className="font-display uppercase text-primary">Total</span>
              <span className="font-display text-3xl text-primary">{formatPrice(order.total)}</span>
            </div>
            {order.deliveryFee === null && <p className="mt-1 text-right text-xs text-muted-foreground">+ frete a combinar</p>}
            <div className="mt-8 flex flex-wrap gap-4">
              <a href={trackingLink(order.id)} target="_blank" rel="noopener noreferrer" className={brandButton({ size: "lg" })}><MessageCircle className="h-5 w-5" /> Acompanhar pelo WhatsApp</a>
              <Link to="/" className={brandButton({ variant: "cream", size: "lg" })}>Voltar à loja</Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">O botão abre uma conversa sua com a Doce Castanha. Seu pedido já foi enviado — não é preciso reenviá-lo.</p>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
