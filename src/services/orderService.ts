import { STORE_CONFIG } from "@/config/store";
import { cityLabel, deliveryFee } from "@/data/delivery";
import { PAYMENT_LABELS, type Order, type OrderForm, type OrderItem } from "@/data/order";
import { formatPrice } from "@/data/products";

/**
 * Pedidos. Hoje: registro no navegador (localStorage) + envio ao WhatsApp simulado.
 * Para a infraestrutura real, implemente só `notifyOwner` (POST no endpoint) e
 * troque `saveOrder`/`getOrder` por chamadas à API, mantendo as assinaturas.
 */
const KEY = "dc:orders:v1";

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

function readAll(): Order[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Order[]; } catch { return []; }
}
function saveOrder(o: Order) {
  localStorage.setItem(KEY, JSON.stringify([...readAll().filter((x) => x.id !== o.id), o]));
}
export function getOrder(id: string): Order | undefined {
  return readAll().find((o) => o.id === id);
}

/** Registra o pedido e dispara o envio automático. Só resolve quando o envio foi concluído. */
export async function submitOrder(customer: OrderForm, items: OrderItem[]): Promise<Order> {
  const id = `DC${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const order = buildOrder(id, customer, items, new Date().toISOString());
  saveOrder(order);
  await notifyOwner(order);
  const done = { ...order, notified: true };
  saveOrder(done);
  return done;
}
