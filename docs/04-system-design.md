# 04 – System design

Decisões que sustentam estes diagramas: [ADR 0004](./adr/0004-backend-unico-baas-node.md) (backend único), [ADR 0005](./adr/0005-sem-bff-dedicado.md) (sem BFF), [ADR 0006](./adr/0006-monorepo-vs-multirepo.md) (monorepo), [ADR 0007](./adr/0007-monolito-modular-vs-microsservicos.md) (monólito modular).

## 1. Contexto

```mermaid
flowchart TB
  Resp["Responsável<br/>adulto com e-mail e senha"]
  Crianca["Criança<br/>6 a 18 anos, sem credenciais"]
  Sistema["Plataforma Parenting Tools<br/>web + mobile + backend"]
  Email["Serviço de e-mail<br/>convites e recuperação de senha"]
  Push["Serviços de push<br/>Expo, APNs, FCM"]

  Resp -->|"cria tarefas, aprova, acompanha a semana"| Sistema
  Crianca -->|"vê o dia, executa tarefas, pede ajuda, troca pontos"| Sistema
  Sistema -->|"envia convites"| Email
  Sistema -->|"envia alertas"| Push
  Push -->|"notifica"| Resp
  Push -->|"notifica"| Crianca
```

## 2. Contêineres

```mermaid
flowchart TB
  subgraph Clientes
    Web["Aplicação web<br/>Next.js"]
    Mobile["Aplicativo mobile<br/>React Native + Expo"]
  end

  subgraph Compartilhado["Pacotes compartilhados no monorepo"]
    Core["domain + application + infrastructure"]
    DS["tokens + ui-contracts + icons + i18n"]
  end

  subgraph Backend
    API["API Node.js<br/>Fastify"]
    subgraph Supabase
      Auth["Auth"]
      DB[("PostgreSQL + RLS")]
      RT["Realtime"]
      Storage["Storage privado"]
    end
  end

  ExpoPush["Serviço de push do Expo"]
  Scheduler["Agendador<br/>cron"]

  Web --- Core
  Mobile --- Core
  Web --- DS
  Mobile --- DS

  Web -->|"login, leituras, CRUD simples"| Supabase
  Mobile -->|"login, leituras, CRUD simples"| Supabase
  RT -->|"eventos em tempo real"| Web
  RT -->|"eventos em tempo real"| Mobile
  Web -->|"comandos sensíveis, HTTPS + JWT"| API
  Mobile -->|"comandos sensíveis, HTTPS + JWT"| API
  API -->|"valida JWT"| Auth
  API -->|"transações com chave de serviço"| DB
  API -->|"URLs assinadas"| Storage
  API --> ExpoPush
  ExpoPush --> Mobile
  Scheduler -->|"gera ocorrências, fecha o dia, envia resumo"| API
```

Leitura do diagrama:

- Os dois clientes usam **os mesmos pacotes** de regras e de design system e falam com **o mesmo backend**.
- O cliente acessa o Supabase diretamente para o que não tem lógica; a API concentra o que altera pontos, confirmação e notificações.
- Na web, alertas chegam por tempo real dentro da aplicação. Push no navegador é opcional (backlog, prioridade C).

## 3. Componentes de um cliente (web ou mobile)

```mermaid
flowchart LR
  subgraph App["apps/web ou apps/mobile"]
    Rotas["Rotas e layouts"]
    Telas["Telas por módulo"]
    VM["Hooks de view model"]
    Root["Composition root<br/>injeta adaptadores"]
    Tema["Provedor de tema e preferências"]
  end
  subgraph UI["ui-web ou ui-native"]
    Comp["Componentes"]
  end
  subgraph Pacotes
    UC["application: casos de uso e portas"]
    Dom["domain: entidades e políticas"]
    Infra["infrastructure: adaptadores"]
    Tok["tokens"]
  end

  Rotas --> Telas --> VM --> UC --> Dom
  Telas --> Comp --> Tok
  Tema --> Tok
  Root --> Infra
  Infra -. implementa portas .-> UC
  Infra -->|"SDK"| Sup["Supabase"]
  Infra -->|"HTTP"| Api["API Node.js"]
```

## 4. Componentes da API

```mermaid
flowchart LR
  subgraph API["apps/api"]
    HTTP["Rotas HTTP + validação de entrada"]
    AuthMw["Autenticação e contexto<br/>família, papel"]
    subgraph Modulos["Módulos"]
      Conf["confirmacao"]
      Gam["gamificacao"]
      Loja["loja"]
      Conta["conta: convites e pareamento"]
      Ajuda["ajuda"]
      Alertas["alertas"]
      Jobs["tarefas agendadas"]
    end
    Bus["Eventos de domínio em memória"]
    Repo["Repositórios Postgres"]
    Notif["Adaptador de push"]
  end
  Dom["packages/domain"]

  HTTP --> AuthMw --> Modulos
  Conf --> Bus
  Loja --> Bus
  Ajuda --> Bus
  Bus --> Gam
  Bus --> Alertas
  Modulos --> Dom
  Modulos --> Repo
  Alertas --> Notif
  Jobs --> Repo
```

## 5. Modelo de dados

```mermaid
erDiagram
  FAMILY ||--o{ GUARDIAN : possui
  FAMILY ||--o{ CHILD : possui
  FAMILY ||--o{ INVITE : emite
  FAMILY ||--o{ TASK : define
  FAMILY ||--o{ REWARD : cadastra
  FAMILY ||--o{ CHOICE_GROUP : define
  CHILD ||--o{ CHILD_DEVICE : pareia
  CHILD ||--o{ TASK_ASSIGNMENT : recebe
  TASK ||--o{ TASK_ASSIGNMENT : atribui
  TASK ||--o{ TASK_STEP : contem
  TASK }o--|| CATEGORY : pertence
  CATEGORY }o--|| SKILL : desenvolve
  CHOICE_GROUP ||--o{ TASK : agrupa
  TASK ||--o{ OCCURRENCE : gera
  CHILD ||--o{ OCCURRENCE : executa
  OCCURRENCE ||--o{ APPROVAL_LOG : registra
  OCCURRENCE ||--o| HELP_REQUEST : origina
  GUARDIAN ||--o{ APPROVAL_LOG : decide
  CHILD ||--o{ POINTS_LEDGER : acumula
  CHILD ||--o{ CHILD_SKILL : evolui
  SKILL ||--o{ CHILD_SKILL : mede
  CHILD ||--o{ CHILD_ACHIEVEMENT : conquista
  REWARD ||--o{ REDEMPTION : trocada
  CHILD ||--o{ REDEMPTION : solicita
  CHILD ||--o{ SCHOOL_EVENT : tem
  SCHOOL_EVENT ||--o{ TASK : prepara
  GUARDIAN ||--|| PREFERENCES : configura
  CHILD ||--|| PREFERENCES : usa
  GUARDIAN ||--o{ PUSH_TOKEN : registra
  CHILD_DEVICE ||--o{ PUSH_TOKEN : registra

  FAMILY {
    uuid id PK
    string name
    string timezone
    string guardian_pin_hash
  }
  GUARDIAN {
    uuid id PK
    uuid family_id FK
    uuid auth_user_id
    string display_name
    time digest_time
  }
  CHILD {
    uuid id PK
    uuid family_id FK
    string nickname
    string avatar
    string school_stage
    boolean archived
  }
  TASK {
    uuid id PK
    uuid family_id FK
    uuid category_id FK
    uuid choice_group_id FK
    string title
    string icon
    json recurrence
    string period
    time scheduled_time
    int timer_minutes
    string confirmation_level
    int points
    boolean free_order
    boolean archived
    string support_level
  }
  TASK_STEP {
    uuid id PK
    uuid task_id FK
    int position
    string text
    string image
  }
  OCCURRENCE {
    uuid id PK
    uuid task_id FK
    uuid child_id FK
    date day
    string status
    int position
    int current_step
    string evidence_path
    int points_snapshot
    string title_snapshot
  }
  APPROVAL_LOG {
    uuid id PK
    uuid occurrence_id FK
    uuid guardian_id FK
    string decision
    string message
    timestamp created_at
  }
  POINTS_LEDGER {
    uuid id PK
    uuid child_id FK
    int amount
    string reason
    uuid reference_id
    string idempotency_key
    timestamp created_at
  }
  REWARD {
    uuid id PK
    uuid family_id FK
    string title
    string icon
    int cost
    boolean archived
  }
  REDEMPTION {
    uuid id PK
    uuid reward_id FK
    uuid child_id FK
    string status
    int cost_snapshot
  }
  SCHOOL_EVENT {
    uuid id PK
    uuid child_id FK
    string type
    string title
    date day
    time start_time
  }
  HELP_REQUEST {
    uuid id PK
    uuid occurrence_id FK
    string status
    uuid answered_by FK
  }
  PREFERENCES {
    uuid id PK
    uuid profile_id
    int font_level
    string contrast
    string theme
    string font_family
    string complexity
    boolean reduced_motion
    boolean sounds
    boolean read_aloud
    boolean hide_clock
    string default_support
    time quiet_hours_start
    time quiet_hours_end
  }
```

Observações:

- `POINTS_LEDGER`, `APPROVAL_LOG` e `REDEMPTION` só aceitam escrita da API (ver [07 – Arquitetura backend](./07-arquitetura-backend.md)).
- O saldo é calculado por uma view (`child_balance`) que soma o extrato.
- O painel da semana é uma view (`weekly_panel`) que agrega ocorrências por criança, dia e estado.
- `points_snapshot` e `title_snapshot` preservam o histórico quando a tarefa é editada (RN-13).

## 6. Tempo real e notificações

```mermaid
sequenceDiagram
  participant C as App da criança
  participant API as API Node.js
  participant DB as Postgres
  participant RT as Supabase Realtime
  participant P as App do responsável
  participant Push as Push do Expo

  C->>API: POST /occurrences/{id}/submit
  API->>DB: atualiza ocorrência para ENVIADA
  DB-->>RT: mudança na tabela occurrence
  RT-->>P: evento da família
  P->>P: invalida a consulta da fila de confirmação
  Note over API,Push: Envio de tarefa não gera push imediato (RN-50), entra no resumo diário
  C->>API: POST /occurrences/{id}/help
  API->>DB: cria pedido de ajuda
  API->>Push: notificação imediata aos responsáveis
  Push-->>P: "Lia precisa de ajuda em Lição de casa"
```

Cada cliente assina um canal por família. Ao receber um evento, apenas invalida as consultas afetadas; o dado é sempre relido pelo caminho normal, protegido por RLS.

## 7. Implantação

```mermaid
flowchart LR
  Dev["Pull request no GitHub"] --> CI["GitHub Actions<br/>lint, typecheck, testes, build afetado"]
  CI -->|"merge na main"| Vercel["Vercel<br/>apps/web"]
  CI -->|"merge na main"| Host["Render ou similar<br/>apps/api"]
  CI -->|"merge na main"| Mig["Supabase<br/>migrations"]
  CI -->|"sob demanda"| EAS["EAS Build<br/>apps/mobile"]
  EAS --> Dist["Distribuição interna<br/>APK e TestFlight"]
  Cron["Agendador externo"] --> Host
```

Ambientes: `local` (Supabase local por CLI), `preview` (por pull request, na web) e `producao`. Os provedores são sugestões compatíveis com planos gratuitos; os limites devem ser conferidos pelo time antes de fixar a escolha.

## 8. Riscos técnicos e mitigação

| Risco | Mitigação |
|---|---|
| Política de RLS incorreta expõe dados de outra família | Testes automatizados de RLS com duas famílias de teste; revisão obrigatória em migrations |
| API hospedada em plano gratuito hiberna e atrasa a primeira chamada | Agendador faz chamadas periódicas; cliente mostra estado de carregamento claro |
| Aprovação duplicada por dois responsáveis | Chave de idempotência e restrição única no extrato (RN-30) |
| Ações offline em conflito com o servidor | Fila com idempotência; servidor decide; cliente mostra o estado final sem culpar o usuário |
| Limite do sistema para bloquear notificações no modo foco | Escopo declarado: silenciar apenas as notificações do próprio app |
