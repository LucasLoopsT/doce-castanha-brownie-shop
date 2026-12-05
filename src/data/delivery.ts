// Cidades atendidas e taxas de entrega. "outra" = frete a combinar com a responsável.
export const DELIVERY_CITIES = [
  { value: "santos", label: "Santos", fee: 8 },
  { value: "sao-vicente", label: "São Vicente", fee: 10 },
  { value: "cubatao", label: "Cubatão", fee: 14 },
  { value: "praia-grande", label: "Praia Grande", fee: 15 },
  { value: "outra", label: "Outra cidade", fee: null },
] as const;

export type CityValue = (typeof DELIVERY_CITIES)[number]["value"];

/** Taxa de entrega: 0 para retirada, null quando "a combinar". */
export function deliveryFee(method: "entrega" | "retirada", city?: string): number | null {
  if (method === "retirada") return 0;
  const c = DELIVERY_CITIES.find((x) => x.value === city);
  return c ? c.fee : null;
}

export const cityLabel = (v: string) => DELIVERY_CITIES.find((c) => c.value === v)?.label ?? v;
