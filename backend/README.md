# Doce Castanha: API

API REST em Node.js + TypeScript + Express.

- **Login:** o usuário informa o e-mail, recebe um código de 6 dígitos pela **Resend** e troca o código por um **JWT**.
- **Dados:** CRUD persistido em **arquivos JSON dentro de um repositório do GitHub** (cada gravação é um commit).

## Como rodar localmente

Requisitos: Node.js 20 ou superior.

```bash
npm install
cp .env.example .env     # edite JWT_SECRET e AUTH_ADMIN_EMAILS
npm run dev              # http://localhost:3001
```

Sem `RESEND_API_KEY` o código de login aparece **no console do servidor**, e sem `GITHUB_TOKEN` os dados ficam em `./data/*.json`. Os dois atalhos só funcionam fora de produção.

Gere um segredo JWT com:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Desenvolvimento com recarga automática |
| `npm run build` | Compila para `dist/` |
| `npm start` | Produção (`node dist/server.js`) |
| `npm run typecheck` | Verifica tipos |
| `npm test` | Roda os testes (sem rede: e-mail e GitHub são simulados) |

## Endpoints

| Método e rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /health` | público | Verificação de saúde |
| `POST /api/auth/request-code` `{ email }` | público | Envia o código (resposta igual para e-mail autorizado ou não) |
| `POST /api/auth/verify-code` `{ email, codigo }` | público | Devolve `{ token, email, papel }` |
| `GET /api/auth/me` | token | Usuário do token |
| `GET /api/<recurso>[/:id]` | público (se `leitura: 'publica'`) | Leitura |
| `GET/POST/PUT/DELETE /api/admin/<recurso>[/:id]` | token de admin | CRUD completo |

Respostas de erro têm sempre o formato `{ "erro": "mensagem", "detalhes"?: [...] }`.
Chamadas autenticadas usam `Authorization: Bearer <token>`.

## Adicionando um recurso

Crie `src/resources/<nome>.ts` com `defineResource` (tipo + schema dos campos) e registre em `src/resources/registry.ts`. O CRUD, a validação e a persistência saem prontos.

## Dados no GitHub

- Crie um repositório **dedicado aos dados** (privado) e um token *fine-grained* com acesso só a ele e a permissão **Contents: Read and write**.
- Cada gravação gera um commit com `[skip ci]`; o histórico do Git é o seu backup e o seu log de auditoria.
- Se o repositório estiver ligado a um deploy automático, aponte o deploy para outro repositório ou ignore commits da pasta de dados.
- Pensado para **dados pequenos e poucas gravações** (painéis, catálogos, cadastros). Não use como banco para alto volume.

## Variáveis de ambiente

Veja `.env.example`. Em produção são obrigatórias: `JWT_SECRET`, `CORS_ORIGINS`, `AUTH_ADMIN_EMAILS`, `RESEND_API_KEY`, `MAIL_FROM`, `GITHUB_TOKEN`, `GITHUB_REPO`. Se algo faltar ou estiver com o valor de exemplo, o servidor não sobe e explica o que corrigir.
