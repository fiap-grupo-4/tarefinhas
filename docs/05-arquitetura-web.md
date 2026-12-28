# 05 – Arquitetura da aplicação web

Decisões de base: [ADR 0002](./adr/0002-nextjs-vs-reactjs-na-web.md) (Next.js), [ADR 0005](./adr/0005-sem-bff-dedicado.md) (sem BFF), [ADR 0007](./adr/0007-monolito-modular-vs-microsservicos.md) (monólito modular), [ADR 0008](./adr/0008-clean-architecture-e-patterns.md) (Clean Architecture).

## Stack

| Item | Escolha |
|---|---|
| Framework | Next.js (App Router), TypeScript estrito |
| UI | `packages/ui-web` (HTML semântico + CSS Modules com variáveis CSS dos tokens) |
| Dados do servidor | TanStack Query chamando casos de uso |
| Formulários | Campos controlados + validações do pacote `domain` (Zod), com o componente `Form` de `shared/` |
| Sessão | Supabase Auth (PKCE) no armazenamento do navegador, ver [Sessão](#sessão) |
| Testes | Vitest + Testing Library; Playwright com axe para ponta a ponta |

As versões devem ser fixadas no início da implementação, preferindo as estáveis mais recentes compatíveis entre si.

## Camadas

```mermaid
flowchart TB
  subgraph Next["apps/web"]
    App["app/: rotas e layouts"]
    Mod["modules/: telas e view models por módulo"]
    Comp["composition/: composition root e provedores"]
  end
  UIW["packages/ui-web"]
  Appl["packages/application"]
  Dom["packages/domain"]
  Infra["packages/infrastructure"]

  App --> Mod
  Mod --> UIW
  Mod --> Appl
  Appl --> Dom
  Comp --> Infra
  Infra -.-> Appl
```

- `app/` contém apenas roteamento: cada `page.tsx` importa uma tela de `modules/`.
- `modules/` contém a apresentação de cada módulo. Não acessa Supabase, `@app/infrastructure` nem `fetch`.
- `shared/` contém o que as telas de todos os módulos usam: serviços, consultas, sessão, estados e layout de página.
- `composition/` cria os adaptadores (`container.ts`), os provedores, a proteção de rotas e a navegação dos pais.

## Estrutura de pastas

```
apps/web/
  src/
    app/
      (public)/     /, /entrar, /cadastro, /cadastro/pin, /cadastro/crianca, /cadastro/parear,
                    /recuperar-senha, /nova-senha, /convite/[token]
      (family)/     /painel, /painel/[date], /confirmacoes, /confirmacoes/historico,
                    /tarefas, /tarefas/nova, /tarefas/[id], /recompensas, /agenda, /avisos,
                    /configuracoes, /criancas, /criancas/parear, /familia
      (child)/      reservado para a área da criança (ainda sem telas)
      layout.tsx    lê preferências do cookie, aplica no <html> e monta os provedores
    modules/
      account/  children/  family/  dashboard/  confirmation/  tasks/  store/
      school-calendar/  alerts/  settings/
        screens/  components/  view-models/  index.ts (API pública do módulo)
    shared/
    composition/
    testing/        renderização de teste com o backend em memória
```

## Rotas e proteção

| Grupo | Quem acessa | Verificação |
|---|---|---|
| `(public)` | Qualquer pessoa | Cada tela redireciona conforme a etapa em que a conta está |
| `(family)` | Responsável com PIN, fora do modo criança | `SessionGate`, no cliente |
| `(child)` | Sessão com perfil de criança ativo | A implementar |

A proteção é **no cliente**: não há `middleware` nem verificação no servidor, porque a sessão não vai em cookie. O `SessionGate` não renderiza nada privado antes de saber a sessão, e quem protege os dados são o RLS e a API. Falha ao consultar a sessão mostra erro com "Tentar de novo": não vale como desconectado nem como responsável.

| Estado da sessão | O que acontece em `(family)` |
|---|---|
| `GUARDIAN` com PIN | Entra |
| `GUARDIAN` sem PIN | `/cadastro/pin` |
| `SIGNED_OUT` | `/entrar?next=<caminho interno>` (sem `next` quando a pessoa usou "Sair") |
| `NO_FAMILY` | `/cadastro`, para criar a família (conta anônima não: é aparelho de criança) |
| `PASSWORD_RECOVERY` | `/nova-senha` |
| `CHILD_MODE` | Tela neutra, sai com o PIN (RN-07) |
| `CHILD_DEVICE` | Tela neutra |

## Sessão

`createInfrastructure` roda no navegador, e a sessão do Supabase fica no `localStorage`, junto com a marca do modo criança. A versão anterior deste documento previa cookie `HttpOnly`.

- **Ganho**: web e mobile usam os mesmos adaptadores e casos de uso; não há BFF nem renovação de sessão no servidor (ADR 0005).
- **Custo**: um script injetado na página (XSS) consegue ler o token, o que o cookie `HttpOnly` impediria. Pelo mesmo motivo, o modo criança é uma barreira de uso no aparelho, não um limite de segurança contra quem abre as ferramentas do navegador.
- **Mitigação**: não há `dangerouslySetInnerHTML` nem script de terceiro. Ainda falta uma `Content-Security-Policy`.

Isso **diverge do RNF-25** (cookie `HttpOnly` na web) e das premissas dos ADRs [0002](./adr/0002-nextjs-vs-reactjs-na-web.md) e [0005](./adr/0005-sem-bff-dedicado.md). Voltar ao cookie exige a biblioteca de SSR do Supabase e rever os adaptadores; a decisão é do time.

A API aceita chamadas do navegador só das origens de `PUBLIC_WEB_URL` e `CORS_ORIGINS`. `PUBLIC_WEB_URL` também monta o link de convite, então precisa ser o endereço em que as pessoas abrem a web.

## Peças compartilhadas (`src/shared`)

| Peça | Uso |
|---|---|
| `useUseCases()` | Casos de uso. É o único caminho das telas até o backend |
| `useAppQuery(queryKey, run, { enabled })` | Consulta a partir de um `AppResult`; a falha vira `AppFailure` com `code` |
| `useAppMutation(run, { onSuccess })` | Comando, sem repetição automática |
| `queryKeys` | Raízes das chaves. Filtros entram no fim: `[...queryKeys.history, childId]`. Invalide o que alterar |
| `useFamilyRealtime(familyId)` | Já ligado no layout dos pais: cada evento invalida as chaves do assunto |
| `errorMessage(cause)`, `failureCode(cause)` | Texto de `errors.json` para o código; nunca mostra mensagem técnica |
| `<QueryState query isEmpty empty>` | Carregando, erro com "Tentar de novo" e vazio. Também `<Loading>` e `<Failure>` |
| `<Form onSubmit>` | Ignora envio duplo e leva o foco ao primeiro campo com erro. Use `<Button submit>` |
| `<Page title backTo>` | Tela dentro do menu dos pais. `<StandalonePage title width aside>` para telas sem menu |
| `sharedStyles` | Classes de layout com tokens (`stack`, `list`, `row`, `actions`, `muted`, `link`) |
| `useToast().show(texto, tom)` | Aviso temporário |
| `useSession()`, `useRefreshSession()`, `useSignOut(destino?)` | Sessão atual, releitura depois de mudá-la e saída; trocar de conta ou de família descarta o que estava em cache |
| `useSimpleMode()` | Verdadeiro no modo simples |
| `safeReturnPath(valor)` | Aceita só caminho interno como destino de retorno |

Nos testes, `renderApp(<Tela />, { backend, path, complexity })` e `expectNoAxeViolations(container)`, de `src/testing/render.tsx`, montam a tela sobre o `InMemoryBackend`.

## Fluxo de dados de uma tela

```mermaid
sequenceDiagram
  participant T as Tela (Client Component)
  participant VM as useFilaDeConfirmacao
  participant Q as TanStack Query
  participant UC as AprovarOcorrencias
  participant R as OcorrenciaRepository
  participant API as API Node.js

  T->>VM: aprovar(ids)
  VM->>Q: mutation
  Q->>UC: executar({ ids })
  UC->>R: aprovarEmLote(ids, chaveDeIdempotencia)
  R->>API: POST /approvals/batch
  API-->>R: resultado por item
  R-->>UC: Result
  UC-->>Q: Result
  Q-->>VM: invalida fila e painel
  VM-->>T: feedback de sucesso ou itens com falha
```

## Preferências e tema

1. O layout raiz (servidor) lê o cookie de preferências do perfil ativo e escreve atributos no `<html>`: `data-theme`, `data-contrast`, `data-font`, `data-font-level`, `data-complexity`, `data-motion`.
2. As variáveis CSS geradas por `packages/tokens` mudam conforme esses atributos. Não há flash de tema.
3. Ao trocar de perfil ou alterar preferências, o provedor de tema atualiza os atributos, o cookie e o backend.
4. Tamanhos de fonte usam `rem`, respeitando a escala configurada no navegador (RN-54).

Detalhes em [09 – Acessibilidade](./09-acessibilidade.md).

## Modo simples x padrão

A mesma rota serve os dois modos. A tela consulta `complexity` e escolhe a variante de layout:

- **Padrão**: listas e painéis lado a lado (ex.: painel com todas as crianças).
- **Simples**: uma ação principal por tela, em passos (ex.: uma criança por vez; fila de confirmação um item por vez).

A lógica (view model) é a mesma; muda apenas a composição visual.

## Modo foco na web

- Layout próprio sem cabeçalho, menu ou avisos.
- Alertas em tempo real do app ficam suspensos durante a sessão.
- Tela cheia opcional pela API de Fullscreen; `Esc` sai do modo foco e pausa o temporizador (RN-21).

## Tempo real

Um provedor assina o canal da família e traduz eventos em invalidação de consultas. As telas não conhecem o Supabase.

## Testes

| Nível | Ferramenta | Alvo |
|---|---|---|
| Unitário | Vitest | View models com repositórios em memória |
| Componente | Testing Library + axe | Telas críticas nos modos simples e padrão |
| Ponta a ponta | Playwright + axe | Cadastro, criar tarefa, executar tarefa guiada, aprovar em lote, trocar pontos |
| Visual | Storybook de `ui-web` | Componentes em todos os temas |

## Regras de arquitetura verificadas por lint

- `app/` só importa de `modules/*/index.ts` e `composition/`.
- `modules/x` não importa de dentro de `modules/y`, apenas de `modules/y/index.ts`.
- Nenhum arquivo de `modules/` importa `@supabase/*`, `@app/infrastructure` ou `composition/container`, nem usa `fetch`.
