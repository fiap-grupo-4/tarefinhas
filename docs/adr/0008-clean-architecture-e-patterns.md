# ADR 0008 – Clean Architecture e patterns adotados

- **Status**: aceito
- **Relacionados**: [ADR 0006](./0006-monorepo-vs-multirepo.md), [ADR 0007](./0007-monolito-modular-vs-microsservicos.md), docs [05](../05-arquitetura-web.md), [06](../06-arquitetura-mobile.md), [07](../07-arquitetura-backend.md)

## Contexto

O briefing exige camada de domínio isolada, casos de uso independentes de UI e adaptadores e interfaces bem definidos. O produto tem regras de negócio relevantes (confirmação, pontos, habilidades, escolhas) que precisam se comportar de forma idêntica em web e mobile.

## Decisão

Adotar **Clean Architecture organizada por módulo de negócio**, com domínio e casos de uso em pacotes compartilhados entre web, mobile e API.

### Camadas

```mermaid
flowchart LR
  subgraph Apresentacao["Apresentação: apps/web e apps/mobile"]
    Tela["Tela"] --> VM["Hook de view model"]
  end
  subgraph Aplicacao["Aplicação: packages/application"]
    UC["Caso de uso"] --> Porta["Porta (interface)"]
  end
  subgraph Dominio["Domínio: packages/domain"]
    Ent["Entidades, objetos de valor, políticas"]
  end
  subgraph Infra["Infraestrutura: packages/infrastructure"]
    Adapt["Adaptadores: Supabase, API, armazenamento, notificações"]
  end
  VM --> UC
  UC --> Ent
  Adapt -. implementa .-> Porta
  Adapt --> Ent
```

Regra de dependência: o código aponta sempre para dentro. `domain` não importa nada; `application` importa só `domain`; `infrastructure` implementa as portas; as aplicações montam tudo.

### Patterns e onde se aplicam

| Pattern | Onde | Por quê |
|---|---|---|
| **Use Case** (um caso de uso por classe ou função, com entrada e saída tipadas) | `application` | Requisito do briefing; reutilizado por web e mobile; testável sem UI |
| **Repository** (porta + adaptador) | Portas em `application`, implementações em `infrastructure` | Isola Supabase e API; permite implementação em memória para testes e fila offline no mobile |
| **Injeção de dependência por composição** (um "composition root" por aplicação, exposto por React Context) | `apps/*` | Troca de adaptadores por plataforma sem biblioteca de DI |
| **MVVM com hooks** (tela só renderiza; hook orquestra casos de uso e estado) | `apps/web`, `apps/mobile` | Mantém UI fina; o mesmo view model pode servir às duas plataformas quando não depende de navegação |
| **State** (máquina de estados explícita) | Ciclo de vida da ocorrência; sessão de tarefa guiada | Transições inválidas viram erro de domínio em vez de `if` espalhado |
| **Strategy** | Nível de confirmação (confiança, responsável, evidência); cálculo de recorrência | Novas variações sem alterar o caso de uso |
| **Observer / publicação e assinatura** | Porta de tempo real; eventos de domínio (`OcorrenciaAprovada` aciona gamificação e alertas) | Desacopla módulos, como pede o [ADR 0007](./0007-monolito-modular-vs-microsservicos.md) |
| **Result** (retorno explícito de sucesso ou erro de domínio) | Casos de uso | Erros esperados tratados sem exceções; mensagens claras na UI |
| **Objeto de valor** | `Pontos`, `Periodo`, `Recorrencia`, `NivelDeHabilidade` | Validação em um único lugar |
| **Ledger somente de inserção** | Extrato de pontos; histórico de aprovação | Auditoria e idempotência |
| **Fila de saída (outbox) no cliente** | Mobile offline | Ações feitas sem conexão são reenviadas com chave de idempotência |
| **Compound components** e **tokens semânticos** | `ui-web`, `ui-native` | Componentes flexíveis e temas trocáveis |

### Patterns avaliados e não adotados

| Pattern | Motivo |
|---|---|
| Redux ou store global única | Estado de servidor fica em cache de consultas (TanStack Query); estado local é pequeno. Uma store global acoplaria módulos. |
| CQRS completo e Event Sourcing | Complexidade desproporcional. O extrato de pontos já dá a rastreabilidade necessária. |
| Contêiner de injeção de dependência | Composição manual é suficiente para o tamanho do projeto. |
| Atomic Design como estrutura de pastas | O design system usa categorias por função (ações, formulários, feedback, navegação), mais fáceis de localizar. |

### Estado nas aplicações

| Tipo de estado | Solução |
|---|---|
| Dados do servidor (tarefas, fila, painel) | TanStack Query sobre os casos de uso, invalidado por eventos de tempo real |
| Sessão e perfil ativo | Context no composition root |
| Preferências de acessibilidade | Context de tema, alimentado pelo backend e por cache local |
| Estado de fluxo (tarefa guiada, temporizador) | Máquina de estados local ao módulo |

## Consequências

- Regras como "nunca descontar pontos" vivem em `domain` e são cobertas por testes unitários rápidos.
- A API Node.js reutiliza `domain` para validar no servidor as mesmas regras que o cliente aplica.
- Há mais arquivos e mais indireção do que em um projeto acoplado ao SDK. Para CRUDs simples, o caso de uso é propositalmente fino.

## Critérios de revisão

Se casos de uso de CRUD se mostrarem apenas repasse sem valor, permitir que view models chamem repositórios diretamente nesses casos, mantendo a regra para operações com lógica.
