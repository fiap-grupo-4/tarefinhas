# ADR 0006 – Monorepo x um repositório por aplicação

- **Status**: aceito
- **Relacionados**: [ADR 0003](./0003-design-system-e-compartilhamento.md), [ADR 0008](./0008-clean-architecture-e-patterns.md), [12 – Backlog](../12-backlog.md)

## Contexto

Serão três aplicações (web, mobile, API) e vários pacotes compartilhados (tokens, contratos de UI, ícones, traduções, domínio, casos de uso, infraestrutura). O briefing deixa o time livre para separar ou não os repositórios. O time tem 3 a 4 pessoas.

## Alternativas

| Critério | Monorepo | Multirepo (web + mobile + back + design system) |
|---|---|---|
| Compartilhar domínio, casos de uso e tokens | Importação direta entre workspaces; mudança e uso no mesmo pull request | Exige publicar pacotes em registro e atualizar versões em cada repositório |
| Mudança que atravessa camadas (ex.: novo campo em tarefa) | Um pull request | Três ou quatro pull requests coordenados |
| Coerência web/mobile | Favorecida: contratos quebrados aparecem no mesmo CI | Divergência só aparece ao atualizar versões |
| CI | Um pipeline, com cache e execução apenas do que foi afetado | Um pipeline por repositório, mais simples individualmente |
| Configuração inicial | Mais trabalhosa (workspaces, Metro do React Native, TypeScript) | Simples em cada repositório |
| Conflitos entre pessoas | Controlados por pastas e responsáveis por área | Menores por natureza |
| Entrega do Hackathon | Um link de repositório | Vários links |
| Avaliação | Avaliador enxerga toda a arquitetura em um lugar | Arquitetura fragmentada |

## Decisão

Usar **monorepo** com **pnpm workspaces** e **Turborepo**.

O fator decisivo é a quantidade de código compartilhado. Em multirepo, o time gastaria tempo com versionamento e publicação de pacotes internos em vez de produto. As desvantagens do monorepo (configuração inicial e conflitos) são tratáveis: a primeira é uma história da fundação; a segunda é evitada pela organização do backlog em trilhas por pasta.

## Estrutura

```
apps/
  web/              Next.js
  mobile/           Expo (React Native)
  api/              Fastify (Node.js)
packages/
  domain/           entidades, objetos de valor, regras puras
  application/      casos de uso e portas
  infrastructure/   adaptadores (Supabase, cliente da API, armazenamento)
  tokens/           tokens e temas
  ui-contracts/     tipos de props dos componentes
  ui-web/           componentes para web
  ui-native/        componentes para React Native
  icons/            ícones
  i18n/             textos
  config/           configurações de TypeScript, ESLint e testes
supabase/           migrations, políticas de RLS, seeds
docs/               esta documentação
```

## Regras de dependência entre pacotes

- `domain` não depende de nenhum outro pacote.
- `application` depende apenas de `domain`.
- `infrastructure` depende de `application` e `domain`.
- `ui-web` e `ui-native` dependem de `tokens`, `ui-contracts` e `icons`; nunca de `domain`.
- `apps/*` podem depender de qualquer pacote; pacotes nunca dependem de `apps/*`.

Essas regras são verificadas por lint (restrição de importações) no CI.

## Consequências

- Um `CODEOWNERS` por pasta e as trilhas do backlog reduzem conflitos.
- O Turborepo executa lint, testes e build apenas dos workspaces afetados por cada pull request.
- A combinação pnpm + Expo em monorepo precisa ser validada no início. Se houver bloqueio, a alternativa é configurar o pnpm com instalação "hoisted" ou trocar para npm/yarn workspaces, sem alterar a estrutura de pastas.
- Validação da F-03 (Expo SDK 58, pnpm isolado no Windows): `expo-doctor` passou e o bundle Android foi gerado importando `@app/tokens`; não foi necessário usar `node-linker=hoisted`.

## Critérios de revisão

Separar repositórios passa a fazer sentido se o design system for adotado por outros produtos do grupo (extrair `tokens` e `ui-*` para repositório próprio com publicação em registro) ou se times distintos assumirem cada aplicação.
