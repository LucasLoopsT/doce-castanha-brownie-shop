const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Devolve o e-mail em minúsculas e sem espaços, ou null se não parecer um e-mail. */
export function normalizarEmail(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const e = valor.trim().toLowerCase();
  return e.length <= 254 && EMAIL.test(e) ? e : null;
}
