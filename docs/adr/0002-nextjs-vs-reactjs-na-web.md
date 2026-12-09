# ADR 0002 – Next.js x React.js na web

- **Status**: aceito
- **Relacionados**: [ADR 0003](./0003-design-system-e-compartilhamento.md), [ADR 0005](./0005-sem-bff-dedicado.md), [ADR 0007](./0007-monolito-modular-vs-microsservicos.md), [05 – Arquitetura web](../05-arquitetura-web.md)

## Contexto

O briefing aceita React, Angular ou Next.js. O time já descartou Angular para aproveitar o conhecimento de React no mobile. A dúvida é entre uma SPA em React (Vite) e Next.js, considerando que haverá uma biblioteca separada de design system.

Características da aplicação web:

- Quase toda a aplicação fica atrás de login; SEO importa pouco (apenas uma página de apresentação).
- Duas áreas com permissões diferentes (criança e pais) e proteção de rota.
- Dados que mudam em tempo real (fila de confirmação, pedido de ajuda).
- Preferências de tema e fonte devem ser aplicadas sem "piscar" o tema errado ao carregar.

## Avaliação

| Critério | React SPA (Vite) | Next.js (App Router) |
|---|---|---|
| Consumo de biblioteca de design system externa | Sem restrições | Funciona; componentes interativos da biblioteca precisam declarar `"use client"` e a biblioteca deve ser transpilada (`transpilePackages`) ou publicada já compilada |
| Proteção de rotas por área | No cliente, após carregar o bundle | No servidor (middleware e layouts), antes de renderizar |
| Aplicar tema e fonte sem flash | Exige script inline manual | Preferências lidas de cookie no layout do servidor e aplicadas no HTML inicial |
| Sessão | Token acessível ao JavaScript | Cookie `HttpOnly` gerenciado no servidor |
| Roteamento e layouts aninhados | Biblioteca adicional (React Router) | Nativo, por arquivos; espelha o Expo Router do mobile |
| Tempo real e interatividade | Natural | Igual, em componentes de cliente |
| Complexidade | Menor | Maior: fronteira servidor/cliente exige disciplina |
| Deploy | Qualquer hospedagem estática | Vercel ou servidor Node |
| Página pública de apresentação | Sem pré-renderização | Renderizada no servidor |

## Decisão

Usar **Next.js com App Router**.

Motivos principais: proteção de rotas e sessão no servidor, aplicação das preferências de acessibilidade já no primeiro HTML e estrutura de rotas equivalente à do Expo Router.

Uma SPA em React atenderia os requisitos funcionais. A escolha por Next.js é por esses três ganhos, não por necessidade de SEO.

## Regras de uso para conter a complexidade

- Server Components apenas para layout, verificação de sessão e leitura inicial de preferências.
- Telas com interação e tempo real são Client Components que chamam os casos de uso compartilhados (ver [ADR 0008](./0008-clean-architecture-e-patterns.md)).
- Regras de negócio não ficam em Route Handlers nem em Server Actions; ficam nos pacotes `domain` e `application` e na API (ver [ADR 0005](./0005-sem-bff-dedicado.md)).

## Consequências

- A biblioteca `ui-web` precisa ser compatível com Server Components (diretiva de cliente nos componentes interativos, sem acesso a `window` na importação).
- O time precisa combinar convenções de onde cada tipo de código vive; elas estão em [05 – Arquitetura web](../05-arquitetura-web.md).

## Critérios de revisão

Rever se a fronteira servidor/cliente gerar mais retrabalho do que benefício nas duas primeiras semanas. A migração para SPA é viável porque as telas dependem apenas de casos de uso e de `ui-web`.
