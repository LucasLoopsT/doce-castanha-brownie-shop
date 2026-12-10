import type { NextFunction, Request, Response } from 'express';

export interface RateLimiterOptions {
  /** Ocorrências permitidas por chave (IP) dentro da janela. */
  max: number;
  windowMs: number;
  /** Mensagem do 429. */
  mensagem: string;
  now?: () => number;
}

/**
 * Limitador em memória (uma instância do servidor). O middleware só BLOQUEIA quando o limite já foi atingido;
 * quem decide o que conta é o controller, chamando `registrar` (ex.: toda chamada, ou só as falhas) e `limpar`.
 */
export function createRateLimiter(opts: RateLimiterOptions) {
  const now = opts.now ?? Date.now;
  const contagem = new Map<string, { count: number; expira: number }>();

  const atual = (chave: string) => {
    const f = contagem.get(chave);
    if (f && f.expira <= now()) {
      contagem.delete(chave);
      return undefined;
    }
    return f;
  };

  return {
    middleware(req: Request, res: Response, next: NextFunction): void {
      const f = atual(req.ip ?? 'desconhecido');
      if (f && f.count >= opts.max) {
        res.set('Retry-After', String(Math.max(1, Math.ceil((f.expira - now()) / 1000))));
        res.status(429).json({ erro: opts.mensagem });
        return;
      }
      next();
    },
    registrar(chave: string): void {
      const f = atual(chave);
      if (f) f.count++;
      else contagem.set(chave, { count: 1, expira: now() + opts.windowMs });
      if (contagem.size > 5000) for (const [k, v] of contagem) if (v.expira <= now()) contagem.delete(k);
    },
    limpar(chave: string): void {
      contagem.delete(chave);
    },
  };
}

export type RateLimiter = ReturnType<typeof createRateLimiter>;
