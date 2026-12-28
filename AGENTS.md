# AGENTS.md

## Visão geral

Monorepo pnpm + Turborepo com três aplicações: `apps/web` (Next.js), `apps/mobile` (Expo Router) e `apps/api` (Fastify). Pacotes internos usam o escopo `@app/*`. A referência funcional e arquitetural está em `docs/`.

## Comandos

Na raiz:

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format
pnpm format:check
```

Desenvolvimento por aplicação:

```sh
pnpm --filter @app/web dev
pnpm --filter @app/mobile start
pnpm --filter @app/api dev
```

Mobile e Storybooks:

```sh
pnpm --filter @app/mobile run doctor
pnpm --filter @app/mobile run export
pnpm --filter @app/mobile test
pnpm --filter @app/mobile run storybook:start
pnpm --filter @app/mobile run storybook:generate
pnpm --filter @app/mobile run build:storybook
pnpm --filter @app/ui-web dev
pnpm --filter @app/ui-web build
```

O Storybook native fica em `/storybook`, protegido por `__DEV__`. `EXPO_PUBLIC_STORYBOOK_ENABLED=true` ativa o wrapper do Metro; builds normais removem o catálogo do bundle.

Supabase local (requer Docker em execução):

```sh
pnpm db:start
pnpm db:reset
pnpm db:stop
pnpm exec supabase migration new migration_name
pnpm db:types
pnpm db:test
pnpm db:types:api
```

API (Swagger em `/docs`, contratos e integração):

```sh
pnpm --filter @app/api run openapi:export
pnpm generate:api-client
pnpm --filter @app/api run test:integration
```

O seed (`supabase/seed.sql`) cria a família de demonstração com login `ana@demo.dev` / `demo1234`. As suítes de integração exigem o Supabase local de pé e aplicado com `pnpm db:reset`.

A suíte de integração da infrastructure exige `SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SERVICE_ROLE_KEY`, lidas do Supabase local sem serem impressas:

```sh
(
  eval "$(pnpm exec supabase status -o env 2>/dev/null | grep -E '^(PUBLISHABLE_KEY|SERVICE_ROLE_KEY)=')"
  SUPABASE_PUBLISHABLE_KEY="$PUBLISHABLE_KEY" SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" \
    pnpm --filter @app/infrastructure run test:integration
)
```

Domínio e application com cobertura:

```sh
pnpm --filter @app/domain run test:coverage
pnpm --filter @app/application run test:coverage
```

## Convenções

- Código, identificadores, arquivos de código, estados, erros e commits em inglês.
- Textos de interface centralizados em `packages/i18n` em pt-BR; documentação em `docs/` em português.
- Rotas web atuais usam grupos `(public)`, `(family)` e `(child)`.
- Pacotes internos exportam TypeScript diretamente de `src`; `@app/tokens` é a exceção e gera `dist/tokens.css` e `dist/tokens.json` antes dos consumidores.
- Domínio não depende de outros pacotes; `application` só depende de `domain`; `infrastructure` depende de `application` e `domain`; pacotes nunca dependem de aplicações.
- Módulos de negócio em inglês, iguais nos três pacotes e na API: `account`, `children`, `tasks`, `confirmation`, `dashboard`, `gamification`, `store`, `school-calendar`, `help`, `alerts`, `settings` (a API tem também `jobs`). Cada módulo expõe sua API pública por `index.ts`; imports profundos entre módulos são bloqueados por lint e teste de arquitetura.
- `application` implementa as portas dos clientes; `@app/application/testing` (`createUseCases`, `InMemoryBackend`, `createSampleFamily`, suítes de contrato em `testing/contracts`) permite montar os apps sem backend e verifica adaptadores da infra.
- `infrastructure` implementa as portas: leituras e CRUD simples via `supabase-js` com RLS, comandos sensíveis via cliente tipado gerado do OpenAPI (`src/api-client/`). `createInfrastructure({ supabaseUrl, supabasePublishableKey, apiUrl, storage })` monta portas e casos de uso.
- A API usa Kysely + `pg` com transações reais (`SELECT ... FOR UPDATE`) e exige `Idempotency-Key` nos comandos sensíveis. O cliente envia `X-Active-Child-Id` quando o modo criança está ativo.
- Jobs agendados chamam `POST /jobs/*` com o cabeçalho `X-Jobs-Secret`; o agendador é o workflow `scheduled-jobs.yml` (GitHub Actions cron). Jobs são idempotentes.
- Componentes visuais usam somente tokens semânticos. `ui-web` e `ui-native` não dependem do domínio.
- O tema tem duas áreas (`guardian` e `child`), resolvidas por `resolveTheme(preferencias, sistema, area)`. Na web a área é escopada pelo atributo `data-area` nos grupos de rota; no mobile o `ThemeProvider` recebe `area`. Valores visuais em `docs/11-padrao-visual.md`.
- Telas ficam em `modules`; rotas importam apenas a API pública do módulo. `modules` não acessam Supabase nem `fetch`.
- Migrations pertencem à trilha Backend e recebem timestamp do Supabase CLI.
- Não versionar `.env` nem segredos. Use os arquivos `.env.example` como referência.

## Glossário dos documentos para o código

| Documentos                            | Código                                             |
| ------------------------------------- | -------------------------------------------------- |
| Família, Responsável, Criança         | `Family`, `Guardian`, `Child`                      |
| Tarefa, Ocorrência, Etapa             | `Task`, `Occurrence`, `TaskStep`                   |
| Pontos, Período, Recorrência          | `Points`, `Period`, `Recurrence`                   |
| PENDENTE                              | `PENDING`                                          |
| EM_ANDAMENTO                          | `IN_PROGRESS`                                      |
| ENVIADA                               | `SUBMITTED`                                        |
| APROVADA                              | `APPROVED`                                         |
| DEVOLVIDA                             | `RETURNED`                                         |
| NAO_REALIZADA                         | `NOT_DONE`                                         |
| Confiança, Responsável, Evidência     | `TRUST`, `GUARDIAN`, `EVIDENCE`                    |
| Manhã, Tarde, Noite                   | `MORNING`, `AFTERNOON`, `NIGHT`                    |
| SALDO_INSUFICIENTE                    | `INSUFFICIENT_BALANCE`                             |
| OCORRENCIA_JA_APROVADA                | `OCCURRENCE_ALREADY_APPROVED`                      |
| conta, confirmacao, gamificacao, loja | `account`, `confirmation`, `gamification`, `store` |
| AprovarOcorrencias                    | `ApproveOccurrences`                               |
| useFilaDeConfirmacao                  | `useConfirmationQueue`                             |

## Versões e exceções conhecidas

- Node 24, pnpm 10.32.1 e TypeScript 6.
- ESLint 9 é obrigatório pelo ecossistema Next atual; ESLint 10 e TypeScript 7 ainda não são compatíveis com todos os plugins.
- `eslint-plugin-react-native-a11y` declara peer apenas até ESLint 8, mas está funcional no flat config com ESLint 9. Reavaliar ao atualizar.
- `pnpm-workspace.yaml` exige sete dias de publicação para novas dependências. Não contornar essa política para obter patches recém-lançados.
- `apps/mobile/package.json` exclui temporariamente `expo`, `expo-router`, `expo-status-bar` e `react-native-screens` da validação de versões do Expo porque o SDK exigiu patches com menos de sete dias. Remover itens da exclusão quando as versões exigidas estiverem maduras e atualizar o lockfile.
- EAS CLI está em 27.11 porque a linha 28 ainda estava dentro da janela de sete dias na configuração inicial. O CLI é executado com `pnpm dlx`, não instalado no projeto, como recomendado pelo `expo-doctor`.
- OpenDyslexic é distribuída sob SIL OFL 1.1; a licença acompanha os arquivos em `packages/tokens/assets/fonts`. Lucide usa ISC.

## CD e configuração manual

- Web: conectar o repositório na Vercel com root `apps/web` e framework Next.js. Previews por PR são esperados.
- API: criar o blueprint `render.yaml` no Render; deploy automático da `main` e health check `/health` já configurados.
- Migrations: configurar `SUPABASE_DB_URL` nos segredos do GitHub com a string do pooler em modo sessão (Dashboard → Connect → Session pooler, porta 5432), que é IPv4 e funciona no Actions.
- EAS: rodar `pnpm --dir apps/mobile dlx eas-cli@27.11.0 init` para ligar o projeto Expo e preencher o `projectId` gerado em `app.json`. Configurar `EXPO_TOKEN` no GitHub e executar o workflow manual `EAS Build`.
- Substituir `@fiap-grupo-4/tarefinhas-maintainers` em `.github/CODEOWNERS` pelo time real do grupo.
- Variáveis de produção seguem os `.env.example`; a chave de serviço do Supabase existe apenas na API.
