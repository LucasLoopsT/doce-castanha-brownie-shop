import type { AnyResource } from './define';
import { produtos } from './produtos';
// <resources:imports>

/**
 * Lista de recursos expostos pela API. Cada item vira CRUD completo:
 *   GET /api/<nome>[/:id] (se leitura 'publica') e GET/POST/PUT/DELETE em /api/admin/<nome>[/:id].
 * Use `python scripts/add_resource.py` (da skill) para criar um recurso e registrá-lo aqui automaticamente.
 */
export const resources: AnyResource[] = [
  produtos,
  // <resources:list>
];
