export const ORDER_STATUSES = [
  { value: "recebido", label: "Recebido" },
  { value: "em_preparo", label: "Em preparo" },
  { value: "pronto", label: "Pronto p/ retirada/entrega" },
  { value: "concluido", label: "Concluído" },
  { value: "cancelado", label: "Cancelado" },
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number]["value"];
export const OPEN_STATUSES: OrderStatus[] = ["recebido", "em_preparo", "pronto"];
export const statusLabel = (s: string) => ORDER_STATUSES.find((x) => x.value === s)?.label ?? s;
