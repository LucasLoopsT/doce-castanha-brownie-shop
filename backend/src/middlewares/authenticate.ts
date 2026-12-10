import type { NextFunction, Request, Response } from 'express';
import type { AuthService, Papel, Usuario } from '../services/authService';

/**
 * Exige `Authorization: Bearer <jwt>` válido. Ausente, malformado, inválido ou expirado resulta em 401.
 * Com `papel`, token válido de outro papel resulta em 403. O usuário fica em `res.locals.usuario`.
 */
export function authenticate(auth: AuthService, papel?: Papel) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization ?? '';
    const m = /^Bearer\s+(\S+)$/i.exec(header);
    const usuario = m ? auth.verificarToken(m[1]) : null;
    if (!usuario) {
      res.set('WWW-Authenticate', 'Bearer');
      res.status(401).json({ erro: 'Não autorizado. Faça login novamente.' });
      return;
    }
    if (papel && usuario.papel !== papel) {
      res.status(403).json({ erro: 'Sem permissão para esta ação.' });
      return;
    }
    res.locals.usuario = usuario satisfies Usuario;
    next();
  };
}
