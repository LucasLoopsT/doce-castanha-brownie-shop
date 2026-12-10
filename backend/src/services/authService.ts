import jwt from 'jsonwebtoken';
import { normalizarEmail } from '../utils/email';

export type Papel = 'admin';
export interface Usuario {
  email: string;
  papel: Papel;
}

export interface AuthServiceOptions {
  jwtSecret: string;
  expiresIn: string;
  /** E-mails autorizados a entrar (já normalizados). Todos entram como `admin`. */
  adminEmails: readonly string[];
}

export function createAuthService(opts: AuthServiceOptions) {
  const autorizados = new Set(opts.adminEmails.map((e) => normalizarEmail(e)).filter((e): e is string => !!e));

  return {
    /** Só e-mails da lista autorizada podem receber código e entrar. */
    podeEntrar(email: string): boolean {
      return autorizados.has(email);
    },

    emitirToken(email: string): string {
      return jwt.sign({ role: 'admin' }, opts.jwtSecret, {
        algorithm: 'HS256',
        expiresIn: opts.expiresIn as jwt.SignOptions['expiresIn'],
        subject: email,
      });
    },

    /**
     * Devolve o usuário só para token HS256 válido, não expirado, assinado com o nosso segredo
     * e cujo e-mail AINDA está autorizado (remover um e-mail da lista revoga o acesso na hora).
     */
    verificarToken(token: string): Usuario | null {
      try {
        const p = jwt.verify(token, opts.jwtSecret, { algorithms: ['HS256'] });
        if (typeof p !== 'object' || p === null || p.role !== 'admin' || typeof p.sub !== 'string') return null;
        return autorizados.has(p.sub) ? { email: p.sub, papel: 'admin' } : null;
      } catch {
        return null;
      }
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
