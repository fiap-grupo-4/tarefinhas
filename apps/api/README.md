# @app/api

API Fastify do Tarefinhas. Concentra os **comandos sensíveis** que não podem ir direto ao Supabase: aprovações e devoluções, crédito de pontos, loja, pareamento de dispositivos, PIN do responsável, convites, exclusão da família, evidências e os jobs agendados. Leituras e CRUD simples ficam nos clientes via Supabase/RLS; esta API é o único ponto com a chave de serviço.

## Arquitetura

Mesma Clean Architecture dos clientes: **rotas → casos de uso → domínio**, com repositórios como adaptadores de saída sobre **Kysely + `pg`** (conexão direta, transações reais com `SELECT ... FOR UPDATE`). As regras vêm de `packages/domain`; erros de negócio são mapeados para o formato único de erro (`domain-error-mapper`).

```
src/
  index.ts             bootstrap: loadEnv → createProductionApplication → buildServer
  application.ts       monta use-cases, repositórios, verificador JWT, event bus, jobs
  server.ts            Fastify: error handler, swagger, rate-limit, auth, idempotência
  plugins/
    auth.ts            valida JWT do Supabase e resolve o ator (família, papel, criança)
    idempotency.ts     exige/persiste Idempotency-Key nos comandos
    jobs-auth.ts       segredo X-Jobs-Secret das rotas /jobs/*
    swagger.ts         OpenAPI 3.1 + Swagger UI em /docs
    rate-limit.ts      (via @fastify/rate-limit, 120 req/min)
  modules/<modulo>/
    routes.ts          HTTP + validação Zod de entrada e saída
    use-cases/         orquestração usando @app/domain
    repositories/      queries Kysely sobre db-schema.ts gerado
    index.ts
  shared/
    env.ts             schema Zod das variáveis + loadEnvFile (.env)
    db.ts              Kysely, unit of work, transações
    db-schema.ts       tipos do banco (kysely-codegen, script db:types)
    events.ts          barramento de eventos de domínio em memória
    crypto.ts          scrypt para o PIN do responsável
    actor.ts, result.ts, http-error.ts, domain-error-mapper.ts,
    auth-admin.ts, idempotency-store.ts, storage.ts, clock.ts
  testing/test-application.ts  app de teste com backend em memória
  scripts/export-openapi.ts    gera o openapi.json consumido pela infrastructure
```

### Módulos

| Módulo            | Responsabilidade                                                                        |
| ----------------- | --------------------------------------------------------------------------------------- |
| `account`         | Convites, pareamento (`pairing_code` + sessão anônima), PIN, `DELETE /family`           |
| `tasks`           | Comandos de ocorrência (start/submit/reorder), evidência (`upload-url`), escolha do dia |
| `confirmation`    | Aprovar, devolver, lote (`/approvals/batch`), histórico                                 |
| `gamification`    | Extrato de pontos, progresso da criança                                                 |
| `store`           | Solicitar, entregar e cancelar resgate                                                  |
| `school-calendar` | Eventos escolares                                                                       |
| `help`            | Abrir e responder pedidos de ajuda                                                      |
| `alerts`          | Push tokens, resumo diário (`daily-digest`), notificações                               |
| `jobs`            | `generate-occurrences`, `close-day`, `daily-digest` — idempotentes                      |
| `health`          | `GET /health`                                                                           |

### Segurança e garantias

- **JWT do Supabase** em todas as rotas exceto `/health`; o modo criança usa `X-Active-Child-Id` resolvido contra `child_device` pareado.
- **Idempotência**: comandos sensíveis exigem `Idempotency-Key`; respostas ficam persistidas para replay seguro.
- **Transações**: aprovações e resgates rodam em transação com lock (`FOR UPDATE`), mantendo `points_ledger` e `approval_log` imutáveis e consistentes.
- **Rate limit** global e **jobs** protegidos por `X-Jobs-Secret` (agendador = workflow `scheduled-jobs.yml` do GitHub Actions).

## Uso

```sh
pnpm db:start                 # Supabase local (obrigatório)
pnpm --filter @app/api dev    # http://localhost:3333
```

Swagger UI em `http://localhost:3333/docs` (fora de produção; `ENABLE_API_DOCS=true` para expor em prod). Veja a seção "Documentação da API (Swagger)" no README raiz para obter o JWT da responsável do seed (`ana@demo.dev` / `demo1234`).

Variáveis em `.env` (carregado via `process.loadEnvFile`): `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` são obrigatórias; `SUPABASE_JWT_SECRET`, `JOBS_SECRET`, `EXPO_ACCESS_TOKEN`, `EVIDENCE_BUCKET`, `PUBLIC_WEB_URL`, `CORS_ORIGINS`, `ENABLE_API_DOCS` são opcionais — referência completa em `.env.example`. O navegador só chama a API a partir da origem de `PUBLIC_WEB_URL` e das listadas em `CORS_ORIGINS`: as duas recebem URLs `http(s)` com o esquema; em produção só `https`, e `PUBLIC_WEB_URL` é obrigatória (a API não sobe sem ela).

## Scripts

```sh
pnpm --filter @app/api dev                # tsx watch
pnpm --filter @app/api build && start     # tsup → dist/index.js
pnpm --filter @app/api test               # unitários + contrato HTTP
pnpm --filter @app/api test:integration   # contra Supabase local
pnpm --filter @app/api openapi:export     # exporta o contrato OpenAPI
pnpm --filter @app/api db:types           # regenera db-schema.ts (Kysely)
```
