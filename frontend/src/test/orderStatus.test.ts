import { expect, it } from "vitest";
import { countOrders } from "@/data/orderStatus";

it("em aberto, finalizados e cancelados separados", () => {
  const c = countOrders(["recebido", "em_preparo", "pronto", "concluido", "cancelado", "concluido"].map((status) => ({ status })));
  expect(c).toEqual({ total: 6, open: 3, done: 2, canceled: 1 });
});
