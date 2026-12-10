/** Erro com código HTTP e mensagem segura para devolver ao cliente. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly detalhes?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/** Falha de leitura/gravação dos dados (arquivo ou GitHub). Nunca vaza detalhes ao cliente: só vai para o log. */
export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageError';
  }
}

/** Falha ao enviar e-mail (Resend). Também só vai para o log. */
export class MailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MailError';
  }
}

/** Versão lida está desatualizada (alguém gravou antes). A coleção relê e tenta de novo. */
export class ConflictError extends Error {
  constructor(message = 'Conflito de versão ao gravar.') {
    super(message);
    this.name = 'ConflictError';
  }
}
