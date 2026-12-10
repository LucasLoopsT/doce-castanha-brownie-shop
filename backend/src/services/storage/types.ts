/**
 * Um "documento JSON" persistido em algum lugar (arquivo local ou repositório do GitHub).
 * `version` identifica o conteúdo lido (sha do GitHub / hash do arquivo) e protege contra gravações concorrentes:
 * se o conteúdo mudou desde a leitura, `write` lança ConflictError.
 */
export interface JsonStore<T> {
  /** Lê o documento. Se ainda não existir, devolve `initial` com version=null. Sempre devolve uma CÓPIA. */
  read(opts?: { fresco?: boolean }): Promise<{ data: T; version: string | null }>;
  /** Grava e devolve a nova versão. `mensagem` vira a mensagem do commit no driver GitHub. */
  write(data: T, version: string | null, mensagem: string): Promise<string>;
  /** Descrição para logs (caminho do arquivo ou repo:caminho). */
  readonly descricao: string;
}
