import { ConflictError, StorageError } from '../../utils/errors';
import type { JsonStore } from './types';

const API = 'https://api.github.com';

export interface GithubConn {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface GithubStoreOptions<T> extends GithubConn {
  /** Caminho do arquivo dentro do repositório, ex.: "data/tarefas.json". */
  path: string;
  initial: T;
  /** Quanto tempo uma leitura fica em cache (ms). 0 desliga. Gravações atualizam o cache na hora. */
  cacheTtlMs: number;
  /** Acrescenta "[skip ci]" ao commit para não disparar deploys automáticos a cada gravação. Padrão: true. */
  skipCi?: boolean;
  committer?: { name: string; email: string };
  now?: () => number;
}

const codificarCaminho = (p: string) => p.split('/').map(encodeURIComponent).join('/');

function cabecalhos(token: string, accept = 'application/vnd.github+json'): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'api-resend-github-json',
  };
}

async function chamar(conn: GithubConn, url: string, init: RequestInit, contexto: string): Promise<Response> {
  try {
    return await (conn.fetchImpl ?? fetch)(url, { ...init, signal: AbortSignal.timeout(conn.timeoutMs ?? 15_000) });
  } catch {
    throw new StorageError(`Falha de rede ao chamar o GitHub (${contexto}).`);
  }
}

/** Traduz respostas de erro do GitHub em StorageError com uma dica útil (vai só para o log do servidor). */
async function falha(res: Response, contexto: string): Promise<StorageError> {
  let detalhe = '';
  try {
    detalhe = ((await res.clone().json()) as { message?: string }).message ?? '';
  } catch {
    /* sem JSON */
  }
  if (res.status === 401) return new StorageError(`GitHub recusou o token (${contexto}). Verifique GITHUB_TOKEN (inválido ou expirado).`);
  if ((res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0') {
    return new StorageError(`Limite de requisições da API do GitHub atingido (${contexto}). Aumente GITHUB_CACHE_TTL_MS.`);
  }
  if (res.status === 403) return new StorageError(`GitHub negou acesso (${contexto}). O token precisa da permissão Contents: Read and write no repositório. ${detalhe}`.trim());
  if (res.status === 404) return new StorageError(`GitHub não encontrou o recurso (${contexto}). Confira GITHUB_REPO, GITHUB_BRANCH e se o token enxerga o repositório.`);
  return new StorageError(`GitHub respondeu ${res.status} (${contexto}). ${detalhe}`.trim());
}

/**
 * Confere na inicialização se o token enxerga o repositório, tem permissão de escrita e a branch existe,
 * para o servidor falhar cedo com uma mensagem clara em vez de errar na primeira gravação.
 */
export async function verificarAcessoGithub(conn: GithubConn): Promise<void> {
  const base = `${API}/repos/${conn.owner}/${conn.repo}`;
  const repo = await chamar(conn, base, { headers: cabecalhos(conn.token) }, 'verificar repositório');
  if (!repo.ok) throw await falha(repo, 'verificar repositório');
  const info = (await repo.json()) as { permissions?: { push?: boolean } };
  if (info.permissions?.push === false) {
    throw new StorageError('O GITHUB_TOKEN não tem permissão de escrita no repositório (use Contents: Read and write).');
  }
  const br = await chamar(conn, `${base}/branches/${encodeURIComponent(conn.branch)}`, { headers: cabecalhos(conn.token) }, 'verificar branch');
  if (!br.ok) throw await falha(br, `verificar branch ${conn.branch}`);
}

/**
 * Persiste um JSON como arquivo de um repositório do GitHub, via Contents API (cada gravação é um commit).
 *
 * - Concorrência otimista: o PUT leva o `sha` lido; se o arquivo mudou (409/422), lança ConflictError.
 * - Leituras ficam em cache por `cacheTtlMs`; a gravação atualiza o cache. Com várias instâncias do servidor,
 *   uma pode ver dado até `cacheTtlMs` atrasado (as gravações continuam seguras por causa do sha).
 * - Arquivos acima de 1 MB vêm sem conteúdo na resposta JSON: relê em formato "raw" (vai até 100 MB).
 */
export function createGithubStore<T>(opts: GithubStoreOptions<T>): JsonStore<T> {
  const now = opts.now ?? Date.now;
  const url = `${API}/repos/${opts.owner}/${opts.repo}/contents/${codificarCaminho(opts.path)}`;
  let cache: { data: T; version: string | null; em: number } | null = null;

  const copia = <V>(v: V): V => structuredClone(v);

  async function lerRemoto(): Promise<{ data: T; version: string | null }> {
    const res = await chamar(opts, `${url}?ref=${encodeURIComponent(opts.branch)}`, { headers: cabecalhos(opts.token) }, `ler ${opts.path}`);
    if (res.status === 404) return { data: copia(opts.initial), version: null };
    if (!res.ok) throw await falha(res, `ler ${opts.path}`);
    const json = (await res.json()) as { sha: string; content?: string; encoding?: string };
    let texto: string;
    if (json.encoding === 'base64' && typeof json.content === 'string') {
      texto = Buffer.from(json.content, 'base64').toString('utf8');
    } else {
      const raw = await chamar(opts, `${url}?ref=${encodeURIComponent(opts.branch)}`, { headers: cabecalhos(opts.token, 'application/vnd.github.raw+json') }, `ler ${opts.path} (raw)`);
      if (!raw.ok) throw await falha(raw, `ler ${opts.path} (raw)`);
      texto = await raw.text();
    }
    try {
      return { data: JSON.parse(texto) as T, version: json.sha };
    } catch {
      throw new StorageError(`${opts.path} no GitHub não é um JSON válido. Corrija o arquivo no repositório (nada foi sobrescrito).`);
    }
  }

  return {
    descricao: `github:${opts.owner}/${opts.repo}@${opts.branch}:${opts.path}`,

    async read(o) {
      if (!o?.fresco && cache && opts.cacheTtlMs > 0 && now() - cache.em < opts.cacheTtlMs) {
        return { data: copia(cache.data), version: cache.version };
      }
      const r = await lerRemoto();
      cache = { ...r, em: now() };
      return { data: copia(r.data), version: r.version };
    },

    async write(data, version, mensagem) {
      const body: Record<string, unknown> = {
        message: opts.skipCi === false ? mensagem : `${mensagem} [skip ci]`,
        content: Buffer.from(JSON.stringify(data, null, 2) + '\n', 'utf8').toString('base64'),
        branch: opts.branch,
      };
      if (version) body.sha = version;
      if (opts.committer) body.committer = opts.committer;

      const res = await chamar(
        opts,
        url,
        { method: 'PUT', headers: { ...cabecalhos(opts.token), 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
        `gravar ${opts.path}`,
      );
      // 409: sha desatualizado; 422: sha ausente/incorreto (arquivo já existe, ou foi removido).
      if (res.status === 409 || res.status === 422) {
        cache = null;
        throw new ConflictError();
      }
      if (!res.ok) throw await falha(res, `gravar ${opts.path}`);
      const novo = ((await res.json()) as { content?: { sha?: string } }).content?.sha;
      if (!novo) throw new StorageError('Resposta do GitHub sem o sha do arquivo gravado.');
      cache = { data: copia(data), version: novo, em: now() };
      return novo;
    },
  };
}
