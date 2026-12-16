# Tarefinhas

Tarefinhas é uma plataforma para organizar a rotina das crianças em família, sem cobranças ou punições. Responsáveis cadastram tarefas e acompanham a semana; crianças veem o que fazer agora, executam etapas e evoluem habilidades. Preferências de fonte, contraste, densidade e movimento tornam a experiência acessível em todas as plataformas.

## Aplicações

| Aplicação     | Tecnologia                                | Responsabilidade                                                                                 |
| ------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `apps/web`    | Next.js, App Router e TypeScript          | Áreas dos responsáveis e da criança no navegador, com preferências aplicadas já no HTML inicial. |
| `apps/mobile` | React Native, Expo e Expo Router          | Experiência mobile com os mesmos tokens, textos e regras da web.                                 |
| `apps/api`    | Fastify, Zod e Kysely                     | API para comandos sensíveis, autenticada por JWT do Supabase, com Swagger em `/docs`.            |
| Supabase      | PostgreSQL, Auth, RLS, Realtime e Storage | Banco local por CLI, migrations e, nos próximos marcos, autenticação e dados da família.         |

## Arquitetura do repositório

O monorepo usa **pnpm workspaces** e **Turborepo**. Pacotes internos têm o escopo `@app/*` e são consumidos diretamente como TypeScript, sem publicação em um registro npm.

```text
tarefinhas/
├─ apps/
│  ├─ web/                 Next.js: rotas, módulos e composition root
│  ├─ mobile/              Expo Router: rotas, módulos e adaptadores nativos
│  └─ api/                 Fastify: rotas, módulos e plugins
├─ packages/
│  ├─ domain/              Entidades, objetos de valor e regras puras
│  ├─ application/         Casos de uso e portas
│  ├─ infrastructure/      Adaptadores de banco, API e armazenamento
│  ├─ tokens/              Tokens, temas e geração de CSS/JSON
│  ├─ ui-contracts/        Props compartilhadas dos componentes
│  ├─ ui-web/              Componentes web e Storybook web
│  ├─ ui-native/           Componentes React Native e histórias
│  ├─ icons/               Mesmo catálogo de ícones nas duas plataformas
│  ├─ i18n/                Textos centralizados em pt-BR
│  └─ config/              TypeScript, ESLint e configuração de testes
├─ supabase/               Configuração local e migrations
├─ docs/                   Visão, requisitos, arquitetura, ADRs e backlog
└─ .github/workflows/      CI, migrations e builds EAS
```

As dependências apontam para dentro: `domain` não depende de outros pacotes; `application` depende apenas de `domain`; `infrastructure` implementa as portas; as aplicações montam os adaptadores. Tokens e contratos são compartilhados, mas a implementação visual é separada entre web e native para preservar a acessibilidade de cada plataforma.

Mais detalhes em [System design](docs/04-system-design.md), [Clean Architecture](docs/adr/0008-clean-architecture-e-patterns.md) e [AGENTS.md](AGENTS.md).

## Pré-requisitos

- Node.js 24 (há um arquivo `.nvmrc`)
- pnpm 10.32.1, habilitado pelo Corepack
- Docker Desktop para o Supabase local
- Expo Go ou um development build para testar o mobile em aparelho

## Instalação

```sh
corepack enable
pnpm install
```

Os arquivos `.env.example` documentam as variáveis. As telas de fundação não exigem configuração para abrir; para integrar o Supabase, copie os exemplos de `apps/web`, `apps/mobile` e `apps/api` para o arquivo `.env` correspondente e preencha os valores exibidos por `pnpm db:start`.

Nenhum arquivo `.env` ou segredo deve ser commitado.

## Executar localmente

### Supabase

```sh
pnpm db:start
```

O comando sobe o banco e aplica as migrations. Outros comandos úteis:

```sh
pnpm db:stop       # encerra a stack
pnpm db:reset      # recria o banco LOCAL e reaplica migrations e seed
pnpm db:types      # atualiza os tipos TypeScript do banco
```

### Web, API e mobile

Em terminais separados:

```sh
pnpm --filter @app/web dev
pnpm --filter @app/api dev
pnpm --filter @app/mobile start
```

- Web: `http://localhost:3000`
- API e health check: `http://localhost:3333/health`
- Mobile: use o QR Code do Expo ou `pnpm --filter @app/mobile android` / `ios`

Também é possível iniciar os processos de desenvolvimento do monorepo com `pnpm dev`. O Supabase continua sendo iniciado separadamente.

### Documentação da API (Swagger)

A API expõe o Swagger UI em `http://localhost:3333/docs`, gerado a partir dos schemas Zod de cada rota. Ele fica habilitado fora de produção; em produção, defina `ENABLE_API_DOCS=true` para expô-lo.

```sh
pnpm db:start              # sobe o Supabase local (Auth incluso)
pnpm --filter @app/api dev # API em http://localhost:3333
```

Para testar os endpoints pelo Swagger:

1. Abra `http://localhost:3333/docs`.
2. Clique em **Authorize** e informe um JWT do Supabase (`Bearer <token>`). O seed local cria a responsável `ana@demo.dev` / `demo1234`; o token pode ser obtido com `curl -X POST http://127.0.0.1:54321/auth/v1/token?grant_type=password -H "apikey: <anon-key>" -d '{"email":"ana@demo.dev","password":"demo1234"}'`, usando a anon key exibida por `pnpm db:start` (`pnpm exec supabase status -o env` lista `ANON_KEY`).
3. Comandos sensíveis exigem o cabeçalho `Idempotency-Key`; no modo criança, envie também `X-Active-Child-Id`. Rotas `/jobs/*` usam o segredo `x-jobs-secret`.

O contrato pode ser exportado e usado para regenerar o cliente tipado de `packages/infrastructure`:

```sh
pnpm --filter @app/api run openapi:export
pnpm generate:api-client
```

### Storybook

Web, em `http://localhost:6006`:

```sh
pnpm --filter @app/ui-web dev
```

Native:

```sh
pnpm --filter @app/mobile run storybook:start
```

Abra a rota `/storybook` no aparelho ou emulador. Ela só fica disponível em desenvolvimento; builds normais removem o catálogo do bundle.

## Verificar e testar

Na raiz:

```sh
pnpm lint          # regras de estilo, arquitetura e acessibilidade
pnpm typecheck     # TypeScript estrito em todos os workspaces
pnpm test          # testes unitários e de contrato
pnpm format:check  # formatação com Prettier
```

Comandos complementares:

```sh
pnpm --filter @app/domain run test:coverage  # cobertura do domínio
pnpm --filter @app/api test                  # contrato HTTP da API
pnpm --filter @app/mobile test               # testes com Jest/jest-expo
pnpm --filter @app/mobile run doctor         # validação do projeto Expo
```

## Build

```sh
pnpm build
```

O Turborepo executa o build dos workspaces e respeita as dependências entre eles. Para reproduzir a seleção feita pelo CI em uma alteração:

```sh
pnpm exec turbo run lint typecheck test build --affected
```

| Workspace         | Saída                                  |
| ----------------- | -------------------------------------- |
| `apps/web`        | `.next/`                               |
| `apps/api`        | `dist/index.js`                        |
| `apps/mobile`     | `dist/`, com o bundle Android do Expo  |
| `packages/tokens` | `dist/tokens.css` e `dist/tokens.json` |
| `packages/ui-web` | `storybook-static/`                    |

O build do mobile gera o bundle da aplicação, não um APK/AAB. Para binários e distribuição interna, use o EAS:

```sh
pnpm --dir apps/mobile dlx eas-cli@27.11.0 init
pnpm --dir apps/mobile dlx eas-cli@27.11.0 build --platform android --profile preview
```

O EAS exige uma conta Expo e um projeto vinculado. O workflow manual **EAS Build** também está disponível após configurar `EXPO_TOKEN` no GitHub.

## CI/CD

- Pull requests executam lint, typecheck, testes e build apenas do que foi afetado.
- A web é preparada para deploy na Vercel; a API usa o blueprint `render.yaml`.
- Migrations em `supabase/migrations/**` são publicadas pelo workflow **Deploy Supabase migrations**.
- Builds mobile são executados sob demanda pelo workflow **EAS Build**.

A configuração das contas, dos segredos e do projeto Expo está descrita em [AGENTS.md](AGENTS.md).
