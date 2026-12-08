# 05 – Arquitetura da aplicação web

Decisões de base: [ADR 0002](./adr/0002-nextjs-vs-reactjs-na-web.md) (Next.js), [ADR 0005](./adr/0005-sem-bff-dedicado.md) (sem BFF), [ADR 0007](./adr/0007-monolito-modular-vs-microsservicos.md) (monólito modular), [ADR 0008](./adr/0008-clean-architecture-e-patterns.md) (Clean Architecture).

## Stack

| Item | Escolha |
|---|---|
| Framework | Next.js (App Router), TypeScript estrito |
| UI | `packages/ui-web` (HTML semântico + CSS Modules com variáveis CSS dos tokens) |
| Dados do servidor | TanStack Query chamando casos de uso |
| Formulários | React Hook Form + validações do pacote `domain` (Zod) |
| Sessão | Supabase Auth com cookie `HttpOnly` (biblioteca de SSR do Supabase) |
| Testes | Vitest + Testing Library; Playwright com axe para ponta a ponta |

As versões devem ser fixadas no início da implementação, preferindo as estáveis mais recentes compatíveis entre si.

## Camadas

```mermaid
flowchart TB
  subgraph Next["apps/web"]
    App["app/: rotas, layouts, middleware"]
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
- `modules/` contém a apresentação de cada módulo. Não acessa Supabase nem `fetch` diretamente.
- `composition/` cria os adaptadores e os entrega aos casos de uso.

## Estrutura de pastas

```
apps/web/
  src/
    app/
      (publico)/
        page.tsx                    apresentação
        entrar/  cadastro/  convite/[token]/
      (pais)/
        layout.tsx                  exige sessão de responsável
        painel/                     Painel da semana
        confirmacoes/               Fila de confirmação
        tarefas/  tarefas/nova/  tarefas/[id]/
        recompensas/
        criancas/
        agenda/
        familia/                    responsáveis e convites
        configuracoes/              preferências por perfil
      (crianca)/
        layout.tsx                  exige perfil de criança ativo
        meu-dia/
        tarefa/[ocorrenciaId]/      Tarefa guiada + Modo foco
        escolher/[grupoId]/         Eu escolho
        progresso/
        loja/
      layout.tsx                    lê preferências do cookie e aplica no <html>
    modules/
      conta/  criancas/  tarefas/  confirmacao/  painel/
      gamificacao/  loja/  agenda-escolar/  ajuda/  alertas/  configuracoes/
        (em cada módulo)
        screens/                    telas
        view-models/                hooks
        components/                 componentes específicos do módulo
        index.ts                    API pública do módulo
    composition/
      container.ts                  instancia adaptadores e casos de uso
      providers.tsx                 Query, tema, sessão, tempo real
    middleware.ts                   renova sessão e redireciona por área
```

## Rotas e proteção

| Grupo | Quem acessa | Verificação |
|---|---|---|
| `(publico)` | Qualquer pessoa | Nenhuma |
| `(pais)` | Responsável autenticado | Middleware + layout no servidor |
| `(crianca)` | Sessão com perfil de criança ativo (modo criança ou dispositivo pareado) | Middleware + layout no servidor |

Sair de `(crianca)` para `(pais)` em modo criança exige o PIN do responsável (RN-07).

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
- Nenhum arquivo de `modules/` importa `@supabase/*` ou usa `fetch`.
