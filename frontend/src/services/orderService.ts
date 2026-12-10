import { STORE_CONFIG } from "@/config/store";
import type { Json } from "@/integrations/supabase/types";
import { cityLabel, deliveryFee } from "@/data/delivery";
import { PAYMENT_LABELS, type Order, type OrderForm, type OrderItem } from "@/data/order";
import { formatPrice } from "@/data/products";

/**
 * Pedidos: registrados no Lovable Cloud via create_order. O envio ao WhatsApp da
 * responsável é simulado em `notifyOwner` até existir o endpoint (STORE_CONFIG).
 */
export function buildOrder(id: string, customer: OrderForm, items: OrderItem[], createdAt: string): Order {
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const fee = deliveryFee(customer.method, customer.city);
  return { id, createdAt, customer, items, subtotal, deliveryFee: fee, total: subtotal + (fee ?? 0), notified: false };
}

export function formatAddress(c: OrderForm): string {
  const city = c.city === "outra" ? c.otherCity : cityLabel(c.city);
  return [`${c.street}, ${c.number}`, c.complement, c.district, city, `CEP ${c.cep}`].filter(Boolean).join(", ");
}

export function feeLabel(fee: number | null): string {
  return fee === null ? "A combinar" : fee === 0 ? "Grátis" : formatPrice(fee);
}

/** Mensagem enviada automaticamente à responsável. */
export function buildOwnerMessage(o: Order): string {
  const c = o.customer;
  const lines = [
    `*NOVO PEDIDO — DOCE CASTANHA* (#${o.id})`,
    "",
    `*Cliente:* ${c.firstName} ${c.lastName}`,
    `*Contato:* ${c.phone}`,
    "",
    "*Produtos:*",
    ...o.items.map((i) => `- ${i.quantity}x ${i.name} — ${formatPrice(i.total)}`),
    "",
    `*Entrega/Retirada:* ${c.method === "entrega" ? "Entrega" : "Retirada"}`,
  ];
  if (c.method === "entrega") {
    lines.push("", `*Endereço:* ${formatAddress(c)}`);
    if (c.reference) lines.push(`*Referência:* ${c.reference}`);
  }
  let pay = PAYMENT_LABELS[c.payment];
  if (c.payment === "dinheiro") pay += c.needsChange ? ` (troco para ${formatPrice(Number(c.changeFor.replace(",", ".")))})` : " (sem troco)";
  lines.push(
    "",
    `*Pagamento:* ${pay}`,
    "",
    `*Subtotal:* ${formatPrice(o.subtotal)}`,
    `*Entrega:* ${feeLabel(o.deliveryFee)}`,
    `*Total:* ${formatPrice(o.total)}${o.deliveryFee === null ? " + frete a combinar" : ""}`,
  );
  if (c.notes) lines.push("", `*Observações:* ${c.notes}`);
  return lines.join("\n");
}

/** Link wa.me para o CLIENTE acompanhar o pedido (não é o envio automático). */
export function trackingLink(orderId: string): string {
  const text = `Olá! Acabei de fazer o pedido #${orderId} e gostaria de acompanhar o andamento.`;
  return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

/** Envio automático ao WhatsApp da responsável. Ponto de integração com a infraestrutura futura. */
export async function notifyOwner(order: Order): Promise<void> {
  const message = buildOwnerMessage(order);
  if (!STORE_CONFIG.orderNotifyEndpoint) {
    // Simulação enquanto não há endpoint.
    await new Promise((r) => setTimeout(r, 700));
    console.info("[pedido] envio simulado para a responsável:\n" + message);
    return;
  }
  const res = await fetch(STORE_CONFIG.orderNotifyEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order, message }),
  });
  if (!res.ok) throw new Error("Falha ao enviar o pedido");
}

// Última confirmação fica na sessão do navegador só para exibir a tela de sucesso.
// A fonte oficial dos pedidos é o banco do Lovable Cloud.
const SESSION_KEY = "dc:last-order";
export function getOrder(id: string): Order | undefined {
  try {
    const o = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null") as Order | null;
    return o && o.id === id ? o : undefined;
  } catch { return undefined; }
}

export class OrderError extends Error {
  constructor(public reason: "STORE_CLOSED" | "UNAVAILABLE" | "INVALID" | "NETWORK", message: string) { super(message); }
}

/**
 * Registra o pedido no banco (função create_order: confere loja aberta, preços e frete)
 * e então dispara o envio automático à responsável. Só resolve quando ambos concluem.
 */
export async function submitOrder(customer: OrderForm, items: OrderItem[]): Promise<Order> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase.rpc("create_order", {
    customer: customer as unknown as Json,
    cart: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })) as unknown as Json,
  });
  if (error) {
    const m = error.message;
    if (m.includes("STORE_CLOSED")) throw new OrderError("STORE_CLOSED", "A loja não está aceitando pedidos no momento.");
    if (m.includes("UNAVAILABLE")) throw new OrderError("UNAVAILABLE", "Um dos produtos ficou indisponível. Revise seu carrinho.");
    if (/INVALID|EMPTY/.test(m)) throw new OrderError("INVALID", "Confira os dados do pedido e tente novamente.");
    throw new OrderError("NETWORK", "Não conseguimos enviar seu pedido agora. Tente novamente em instantes.");
  }
  const row = data as unknown as { code: string; created_at: string; items: OrderItem[]; subtotal: number; delivery_fee: number | null; total: number };
  const order: Order = {
    id: row.code, createdAt: row.created_at, customer, items: row.items.map((i) => ({ ...i, unitPrice: Number(i.unitPrice), total: Number(i.total) })),
    subtotal: Number(row.subtotal), deliveryFee: row.delivery_fee === null ? null : Number(row.delivery_fee), total: Number(row.total), notified: false,
  };
  await notifyOwner(order);
  const done = { ...order, notified: true };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(done));
  return done;
}
