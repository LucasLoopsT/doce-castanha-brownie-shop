import type { Request, Response } from 'express';
import type { AuthService, Usuario } from '../services/authService';
import type { CodeService } from '../services/codeService';
import { montarEmailDeCodigo, type Mailer } from '../services/mailer';
import type { RateLimiter } from '../middlewares/rateLimit';
import { normalizarEmail } from '../utils/email';
import { HttpError } from '../utils/errors';

export interface AuthControllerDeps {
  auth: AuthService;
  codes: CodeService;
  mailer: Mailer;
  appName: string;
  codeTtlMin: number;
  /** Conta TODA chamada de pedido de código (por IP). */
  limitePedidos: RateLimiter;
  /** Conta só as verificações que falharam (por IP). */
  limiteVerificacoes: RateLimiter;
}

export function createAuthController(d: AuthControllerDeps) {
  return {
    /**
     * POST /api/auth/request-code  { email } -> 200 { mensagem }
     * A resposta é a mesma para e-mail autorizado ou não (não revela quem pode entrar).
     */
    async pedirCodigo(req: Request, res: Response): Promise<void> {
      const email = normalizarEmail((req.body as { email?: unknown } | undefined)?.email);
      if (!email) throw new HttpError(400, 'Informe um e-mail válido.');
      d.limitePedidos.registrar(req.ip ?? 'desconhecido');

      const emitido = d.codes.emitir(email); // para qualquer e-mail: o cooldown não vaza quem é autorizado
      if (!emitido.ok) {
        res.set('Retry-After', String(emitido.esperaSeg));
        throw new HttpError(429, `Aguarde ${emitido.esperaSeg} segundo(s) para pedir outro código.`);
      }
      if (d.auth.podeEntrar(email)) {
        try {
          await d.mailer.enviar(montarEmailDeCodigo({ para: email, appName: d.appName, codigo: emitido.codigo, ttlMin: d.codeTtlMin }));
        } catch (e) {
          d.codes.descartar(email); // permite tentar de novo imediatamente
          console.error(`[mail] ${(e as Error).message}`);
          throw new HttpError(503, 'Não foi possível enviar o código agora. Tente novamente em instantes.');
        }
      }
      res.json({ mensagem: 'Se o e-mail estiver autorizado, enviamos um código de acesso.' });
    },

    /** POST /api/auth/verify-code  { email, codigo } -> 200 { token, email, papel } | 401 */
    verificarCodigo(req: Request, res: Response): void {
      const body = (req.body ?? {}) as { email?: unknown; codigo?: unknown };
      const email = normalizarEmail(body.email);
      const ip = req.ip ?? 'desconhecido';
      if (!email || typeof body.codigo !== 'string') throw new HttpError(400, 'Informe o e-mail e o código.');

      // Confere sempre (mesmo para e-mail não autorizado) e responde igual em qualquer falha.
      const codigoOk = d.codes.verificar(email, body.codigo.trim());
      if (!codigoOk || !d.auth.podeEntrar(email)) {
        d.limiteVerificacoes.registrar(ip);
        throw new HttpError(401, 'Código inválido ou expirado.');
      }
      d.limiteVerificacoes.limpar(ip);
      res.json({ token: d.auth.emitirToken(email), email, papel: 'admin' });
    },

    /** GET /api/auth/me (exige token) -> { email, papel } */
    me(_req: Request, res: Response): void {
      const u = res.locals.usuario as Usuario;
      res.json({ email: u.email, papel: u.papel });
    },
  };
}
