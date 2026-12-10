import type { Request, Response } from 'express';
import type { ResourceDef } from '../resources/define';
import type { Collection } from '../services/storage';
import { HttpError } from '../utils/errors';
import { validateBySchema } from '../utils/validate';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Handlers CRUD de qualquer recurso. Respostas: 200 (leitura/edição), 201 (criação), 204 (exclusão), 404 (id inexistente). */
export function createCrudController<T extends { id: string }>(colecao: Collection<T>, recurso: ResourceDef<T>) {
  const paraApi = (item: T): unknown => (recurso.paraApi ? recurso.paraApi(item) : item);

  const idDe = (req: Request): string => {
    const id = String(req.params.id ?? '');
    if (!UUID.test(id)) throw new HttpError(400, 'ID inválido.');
    return id;
  };
  const naoEncontrado = () => new HttpError(404, 'Registro não encontrado.');

  return {
    async listar(_req: Request, res: Response): Promise<void> {
      res.json((await colecao.list()).map(paraApi));
    },

    async buscar(req: Request, res: Response): Promise<void> {
      const item = await colecao.get(idDe(req));
      if (!item) throw naoEncontrado();
      res.json(paraApi(item));
    },

    async criar(req: Request, res: Response): Promise<void> {
      const input = validateBySchema(recurso.schema, req.body, 'create') as Omit<T, 'id'>;
      res.status(201).json(paraApi(await colecao.create(input)));
    },

    async atualizar(req: Request, res: Response): Promise<void> {
      const id = idDe(req);
      const patch = validateBySchema(recurso.schema, req.body, 'update') as Partial<Omit<T, 'id'>>;
      const r = await colecao.update(id, patch);
      if (!r) throw naoEncontrado();
      res.json(paraApi(r.after));
    },

    async excluir(req: Request, res: Response): Promise<void> {
      if (!(await colecao.remove(idDe(req)))) throw naoEncontrado();
      res.status(204).end();
    },
  };
}
