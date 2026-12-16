# @app/domain

Núcleo de regras de negócio do Tarefinhas. Contém entidades, objetos de valor, schemas de validação e as políticas puras (máquina de estados de ocorrência, recorrência, pontos e conquistas). É o pacote mais interno da arquitetura: **não depende de nenhum outro pacote** e é compartilhado por web, mobile e API.

## Arquitetura

O código é organizado em **módulos de negócio em inglês**, os mesmos nomes usados em `application`, `infrastructure` e `apps/api`:

| Módulo            | Conteúdo                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `account`         | `Family`, `Guardian`, convites, pareamento de dispositivo, PIN do responsável                      |
| `children`        | `Child`, estágios escolares, arquivamento                                                          |
| `tasks`           | `Task`, `TaskStep`, `Occurrence`, recorrência, geração de ocorrências, períodos, grupos de escolha |
| `confirmation`    | Estratégias de confirmação (`TRUST`, `GUARDIAN`, `EVIDENCE`) e transições de envio/aprovação       |
| `dashboard`       | Visões agregadas (dia, semana) consumidas pelas telas                                              |
| `gamification`    | Ledger de pontos, experiência, níveis, habilidades e conquistas                                    |
| `store`           | `Reward`, `Redemption` e ciclo de troca                                                            |
| `school-calendar` | `SchoolEvent` e regras do calendário escolar                                                       |
| `help`            | `HelpRequest` e ciclo do pedido de ajuda                                                           |
| `alerts`          | Preferências de notificação e regras do resumo diário                                              |
| `settings`        | `Preferences` de acessibilidade (fonte, contraste, densidade, movimento, sons)                     |
| `shared`          | `Result`, `DomainError`/`DomainErrorCode`, `Points`, datas e invariantes transversais              |

Cada módulo expõe sua API pública por `index.ts`; imports profundos entre módulos são bloqueados pela regra `internal-module-boundaries` do ESLint.

### Decisões de design

- **Imutabilidade**: entidades e objetos de valor são tratados como dados; mutações produzem novos objetos ou passam por use-cases.
- **`Result` em vez de exceções** para erros de negócio esperados, com `DomainErrorCode` mapeado para textos pt-BR em `packages/i18n`.
- **Pureza**: nenhuma dependência de IO (rede, banco, relógio). O tempo é injetado via `Clock` quando necessário, o que torna os testes determinísticos.
- Validação de entrada com **Zod**, única dependência do pacote.

## Funcionalidades principais

- `occurrence-state.ts`: máquina de estados `PENDING → IN_PROGRESS → SUBMITTED → APPROVED`, com `RETURNED` e `NOT_DONE`, incluindo permissões por papel.
- `recurrence.ts` + `occurrence-generation.ts`: cálculo de recorrência e `planOccurrences` para gerar as ocorrências de um período.
- `points-ledger.ts`, `experience.ts`, `skills.ts`, `achievements.ts`: política de pontos, progressão de nível/habilidades e desbloqueio de conquistas.
- `confirmation/`: estratégias por nível de confiança — `TRUST` aprova no envio, `GUARDIAN` exige aprovação do responsável, `EVIDENCE` exige foto.

## Uso

```ts
import { planOccurrences, canTransition, type Occurrence } from '@app/domain';
```

## Comandos

```sh
pnpm --filter @app/domain test           # ~160 testes
pnpm --filter @app/domain test:coverage  # cobertura (~99%)
pnpm --filter @app/domain typecheck
```
