import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate';
import type { AuthService } from '../services/authService';
import type { CatalogoService, Loja } from '../services/catalogo';
import { asyncHandler } from '../utils/asyncHandler';
import { validateBySchema } from '../utils/validate';

export function createCatalogoRouter(auth: AuthService, catalogo: CatalogoService): Router {
  const r = Router();
  const admin = authenticate(auth, 'admin');
  r.get('/catalogo', asyncHandler(async (_req, res) => { res.json(await catalogo.montar()); }));
  r.get('/admin/loja', admin, asyncHandler(async (_req, res) => { res.json(await catalogo.lerLoja()); }));
  r.put('/admin/loja', admin, asyncHandler(async (req, res) => {
    const patch = validateBySchema({ isOpen: { tipo: 'booleano' }, theme: { tipo: 'texto', max: 30 } }, req.body, 'update');
    res.json(await catalogo.salvarLoja(patch as Partial<Loja>));
  }));
  return r;
}
