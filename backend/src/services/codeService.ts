import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

export interface CodeServiceOptions {
  /** Segredo do HMAC: o código nunca fica guardado em claro. */
  secret: string;
  ttlMs: number;
  maxAttempts: number;
  /** Intervalo mínimo entre dois pedidos de código para o mesmo e-mail. */
  cooldownMs: number;
  now?: () => number;
  /** Só para testes. */
  gerarCodigo?: () => string;
}

interface Registro {
  hash: Buffer;
  expira: number;
  emitidoEm: number;
  tentativas: number;
}

const CODIGO = /^\d{6}$/;

/**
 * Códigos de uso único (6 dígitos) guardados em memória: uma instância do servidor.
 * Em reinício os códigos pendentes se perdem e o usuário pede outro, o que é aceitável para login.
 *
 * Limites: cada código aceita `maxAttempts` tentativas e depois fica inutilizável; um novo pedido só é aceito
 * após `cooldownMs`. Isso mantém a chance de adivinhar (1 em 1.000.000 por tentativa) desprezível.
 */
export function createCodeService(opts: CodeServiceOptions) {
  const now = opts.now ?? Date.now;
  const gerar = opts.gerarCodigo ?? (() => String(randomInt(0, 1_000_000)).padStart(6, '0'));
  const registros = new Map<string, Registro>();

  const hashDe = (email: string, codigo: string) => createHmac('sha256', opts.secret).update(`${email}:${codigo}`).digest();

  const varrer = () => {
    if (registros.size <= 5000) return;
    for (const [k, v] of registros) if (v.expira <= now()) registros.delete(k);
  };

  return {
    /**
     * Gera um código novo (substitui o anterior). Chame para QUALQUER e-mail, autorizado ou não, e só envie
     * a mensagem se ele for autorizado: assim o cooldown é idêntico e a resposta não revela quem está na lista.
     */
    emitir(email: string): { ok: true; codigo: string } | { ok: false; esperaSeg: number } {
      const anterior = registros.get(email);
      if (anterior && now() - anterior.emitidoEm < opts.cooldownMs) {
        return { ok: false, esperaSeg: Math.max(1, Math.ceil((opts.cooldownMs - (now() - anterior.emitidoEm)) / 1000)) };
      }
      const codigo = gerar();
      registros.set(email, { hash: hashDe(email, codigo), expira: now() + opts.ttlMs, emitidoEm: now(), tentativas: 0 });
      varrer();
      return { ok: true, codigo };
    },

    /** Confere o código. Sucesso consome o registro (uso único). Falhas contam tentativas. */
    verificar(email: string, codigo: unknown): boolean {
      const r = registros.get(email);
      if (!r) return false;
      if (r.expira <= now()) {
        registros.delete(email);
        return false;
      }
      if (r.tentativas >= opts.maxAttempts) return false;
      r.tentativas++;
      if (typeof codigo !== 'string' || !CODIGO.test(codigo)) return false;
      const ok = timingSafeEqual(hashDe(email, codigo), r.hash);
      if (ok) registros.delete(email);
      return ok;
    },

    /** Esquece o código (ex.: o e-mail não pôde ser enviado, então o usuário pode tentar de novo na hora). */
    descartar(email: string): void {
      registros.delete(email);
    },
  };
}

export type CodeService = ReturnType<typeof createCodeService>;
