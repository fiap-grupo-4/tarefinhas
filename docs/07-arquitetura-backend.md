# 07 – Arquitetura do backend

Decisões de base: [ADR 0004](./adr/0004-backend-unico-baas-node.md) (backend único com Supabase + API Node.js), [ADR 0005](./adr/0005-sem-bff-dedicado.md) (sem BFF), [ADR 0007](./adr/0007-monolito-modular-vs-microsservicos.md) (API modular).

## Visão geral

| Parte | Responsabilidade |
|---|---|
| Supabase Auth | Cadastro, login, recuperação de senha, sessões |
| PostgreSQL + RLS | Dados, isolamento por família, views de leitura |
| Supabase Realtime | Eventos de mudança por família |
| Supabase Storage | Fotos de evidência em bucket privado |
| API Node.js (Fastify) | Comandos sensíveis, convites, pareamento, notificações, tarefas agendadas |

## Autenticação e papéis

| Papel | Como obtém sessão | O que pode |
|---|---|---|
| Responsável | E-mail e senha no Supabase Auth | Tudo dentro da própria família |
| Criança em modo criança | Usa a sessão do responsável no mesmo aparelho; o app fica restrito à área da criança e sair exige PIN | Ações da área da criança. A restrição é de interface; a API recebe o identificador da criança ativa e registra a ação como feita no modo criança |
| Criança em dispositivo pareado | Sessão anônima do Supabase Auth, vinculada pela API a uma criança após validar o código de pareamento | Somente o que as políticas de RLS e a API permitem ao papel de criança |

Pareamento de dispositivo:

```mermaid
sequenceDiagram
  participant R as App do responsável
  participant API as API Node.js
  participant DB as Postgres
  participant D as Dispositivo da criança
  participant Auth as Supabase Auth

  R->>API: POST /children/{id}/pairing-codes
  API->>DB: grava hash do código, validade de 10 min
  API-->>R: código de 6 dígitos
  D->>Auth: cria sessão anônima
  Auth-->>D: JWT
  D->>API: POST /pairing/redeem { código }
  API->>DB: valida código, cria child_device (auth_user_id, child_id)
  API-->>D: perfil da criança
  Note over D,DB: a partir daqui o RLS reconhece o usuário como a criança vinculada
```

O responsável pode revogar um dispositivo pareado a qualquer momento. O vínculo por sessão anônima deve ser validado em um spike no início (história B-04 do [backlog](./12-backlog.md)); a alternativa é a API emitir o próprio token de sessão da criança.

## Autorização no banco (RLS)

Duas funções auxiliares em SQL resolvem o contexto do usuário:

- `current_family_id()`: família do responsável ou da criança vinculada ao usuário autenticado.
- `current_child_id()`: criança vinculada, ou nulo se for responsável.

Políticas por tabela:

| Tabela | Responsável | Criança (dispositivo pareado) |
|---|---|---|
| `family`, `guardian` | Lê a própria família; edita o próprio perfil | Sem acesso |
| `child` | Lê e escreve na própria família | Lê o próprio perfil |
| `task`, `task_step`, `task_assignment`, `choice_group`, `category` | Lê e escreve | Lê o que lhe foi atribuído |
| `occurrence` | Lê | Lê as próprias; atualiza apenas `current_step` e `position` |
| `reward` | Lê e escreve | Lê as não arquivadas |
| `school_event` | Lê e escreve | Lê os próprios |
| `preferences` | Lê e escreve as de todos os perfis da família | Lê as próprias |
| `points_ledger`, `approval_log`, `redemption`, `help_request`, `child_skill`, `child_achievement` | Lê | Lê os próprios |
| `invite`, `pairing_code`, `push_token` | Sem acesso direto | Sem acesso direto |

No `guardian`, a edição é limitada à própria linha e às colunas `display_name` e `digest_time`.

A criação de grupo de escolha usa a função `create_choice_group`, que grava o grupo e associa as 2 ou 3 tarefas numa única transação, com os privilégios de quem chama (o RLS decide). Tarefa de outra família, arquivada ou já agrupada cancela tudo.

A tarefa é salva junto com etapas e atribuições pela função `save_task`, numa única transação e com os privilégios de quem chama. Cada tarefa carrega a versão lida (`updatedAt`): gravar sobre uma versão antiga falha com `CONFLICT`, e por isso a edição de um responsável não apaga a de outro nem o grupo de escolha (RN-23). Se a tarefa foi salva e a sincronização das ocorrências falhou, o resultado vem com `occurrencesPending`, e `syncTaskOccurrences` repete só a sincronização.

Um gatilho em `task` impede que categoria, grupo de escolha ou evento escolar apontem para outra família (chaves estrangeiras não passam pelo RLS). Ele roda depois do RLS e com os privilégios de quem chama. Linhas gravadas antes dele não são revistas; a consulta abaixo, somente leitura, lista as que apontam para outra família:

```sql
select t.id, t.family_id,
  coalesce(c.family_id <> t.family_id, false) as foreign_category,
  coalesce(g.family_id <> t.family_id, false) as foreign_choice_group,
  coalesce(e.family_id <> t.family_id, false) as foreign_school_event
from public.task t
join public.category c on c.id = t.category_id
left join public.choice_group g on g.id = t.choice_group_id
left join public.school_event e on e.id = t.school_event_id
where c.family_id <> t.family_id
   or g.family_id <> t.family_id
   or e.family_id <> t.family_id;
```

Os adaptadores de `packages/infrastructure` devolvem `AppResult`: erro de leitura ou gravação chega à interface, e gravação que não alcança nenhuma linha (RLS) falha com `NOT_FOUND`.

Recuperação de senha usa PKCE: o link do e-mail volta para o `redirectTo` com um código de uso único (`?code=`), que só o aparelho que pediu consegue trocar por sessão. Tokens na URL não são aceitos. O app entrega a URL a `openRecoverySession` e a sessão fica como `PASSWORD_RECOVERY` até `updatePassword`. Aberto em outro navegador ou aparelho, o erro é `RECOVERY_LINK_OTHER_DEVICE`, o mesmo de um link já usado. Pedir de novo invalida o link já enviado, mesmo quando o servidor recusa o segundo pedido. Por isso o aparelho recusa um novo pedido para o mesmo e-mail por um minuto (`RATE_LIMITED`), sem chamar o servidor; abrir o link libera um novo pedido. Se a troca do código falha (rede, por exemplo), o cliente descarta o verificador: o erro é `RECOVERY_LINK_INTERRUPTED` e só um novo link resolve. `storage` é obrigatório em `createInfrastructure` e deve ser persistente, ou o código não sobrevive ao recarregamento da página.

`redirectTo` precisa estar na lista de URLs permitidas. Em produção, cadastrar somente a URL exata da tela de nova senha, sem curinga; os curingas de `supabase/config.jsonc` valem apenas para o ambiente local.

`currentSession` distingue `SIGNED_OUT`, `NO_FAMILY`, `PASSWORD_RECOVERY`, `CHILD_DEVICE` (aparelho pareado), `CHILD_MODE` (sessão de responsável num aparelho em modo criança) e `GUARDIAN`. `CHILD_MODE` é um estado próprio para que uma guarda de rota que só aceita `GUARDIAN` não o libere por engano; os dois trazem `hasPin`, lido por `current_family_has_pin()`, que nunca expõe o hash. Uma criança pareada marca como lidas as próprias notificações (só `read_at`).

Modo criança (RN-07): o aparelho guarda a criança marcada por família. `X-Active-Child-Id` só é enviado quando a sessão é de um responsável da família marcada; se a família da sessão não puder ser determinada, a requisição não sai. A conferência do PIN (`/guardian-pin/verify`) vai sem o cabeçalho, porque a API recusa criança arquivada e isso impediria sair do modo. Se a marca não puder ser lida, `currentSession` falha com `STORAGE_ERROR`. O modo criança é uma restrição do cliente: as leituras e escritas diretas no Supabase seguem o RLS do responsável.

Tabelas das duas últimas linhas só recebem escrita da API, que usa a chave de serviço. Mudança de estado da ocorrência (`status`) também é exclusiva da API.

Toda migration que cria tabela deve ativar RLS e incluir teste com duas famílias, verificando que uma não enxerga a outra. A suíte pgTAP em `supabase/tests/database/` roda no job `database` do CI em cada PR e push na `main` (Supabase local + `supabase db reset` + `supabase test db`), e o mesmo job verifica que `database.types.ts`, o `db-schema.ts` da API e o cliente OpenAPI estão atualizados. O seed de demonstração (`supabase/seed.sql`) cria a família demo com login `ana@demo.dev` / `demo1234`.

## API Node.js

### Estrutura

```
apps/api/
  src/
    server.ts                   Fastify, plugins, tratamento de erros
    plugins/
      auth.ts                   valida JWT do Supabase e monta o contexto (família, papel, criança)
      idempotency.ts            cabeçalho Idempotency-Key
    plugins/
      jobs-auth.ts              segredo X-Jobs-Secret das rotas /jobs/*
      swagger.ts                OpenAPI + Swagger UI em /docs (fora de produção)
      rate-limit.ts             limite por usuário nas rotas de comando
    modules/
      account/                  convites, pareamento, PIN, exclusão da família
      tasks/                    comandos de ocorrência, evidência, escolha, reordenação
      confirmation/             enviar, aprovar, devolver, lote, histórico
      gamification/             extrato de pontos e progresso da criança
      store/                    solicitar, entregar, cancelar troca
      school-calendar/          eventos escolares
      help/                     abrir e responder pedido de ajuda
      alerts/                   push imediato e resumo diário
      jobs/                     gerar ocorrências, fechar o dia, resumo diário
        (em cada módulo)
        routes.ts               HTTP: validação de entrada e saída
        use-cases/              orquestração, usa packages/domain
        repositories/           SQL
        index.ts
    shared/
      events.ts                 barramento de eventos de domínio em memória
      db.ts                     conexão Kysely + pg e transações
```

Os módulos usam os mesmos nomes em inglês em `packages/domain`, `packages/application` e `apps/api`. O acesso ao banco usa Kysely sobre `pg` (conexão direta), o que permite transações reais com `SELECT ... FOR UPDATE` nos comandos sensíveis. O Swagger UI em `/docs` é gerado dos schemas Zod e fica habilitado fora de produção ou com `ENABLE_API_DOCS=true`; `pnpm --filter @app/api run openapi:export` grava o contrato em `packages/infrastructure/src/api-client/openapi.json`, e `pnpm generate:api-client` regenera os tipos do cliente.

A API segue a mesma Clean Architecture dos clientes: rotas (adaptador de entrada) → casos de uso → domínio; repositórios e push são adaptadores de saída. As regras de `packages/domain` (máquina de estados, política de pontos) são as mesmas usadas nos clientes.

### Contrato

Todas as rotas exigem `Authorization: Bearer <JWT do Supabase>`, exceto `/health`. Comandos aceitam `Idempotency-Key`.

| Método e rota | Papel | Descrição | Regras |
|---|---|---|---|
| `POST /occurrences/{id}/start` | Criança | Inicia a ocorrência | RN-16 |
| `POST /occurrences/{id}/submit` | Criança | Envia; aprova direto se nível Confiança | RN-25 a RN-27 |
| `POST /occurrences/{id}/help` | Criança | Abre pedido de ajuda | RN-42 a RN-45 |
| `POST /help-requests/{id}/answer` | Responsável | "Estou indo" ou "resolvido" | RN-43 |
| `POST /approvals` | Responsável | Aprova ou devolve uma ocorrência | RN-28 a RN-31 |
| `POST /approvals/batch` | Responsável | Aprova várias; resposta com resultado por item | RN-28 |
| `POST /choice-groups/{id}/choose` | Criança | Registra a escolha do dia | RN-23, RN-24 |
| `POST /redemptions` | Criança | Solicita troca e debita pontos | RN-39 |
| `POST /redemptions/{id}/deliver` | Responsável | Marca como entregue | RN-40 |
| `POST /redemptions/{id}/cancel` | Responsável | Cancela e estorna | RN-40 |
| `POST /invites` | Responsável | Cria convite | RN-04 |
| `POST /invites/{token}/accept` | Responsável convidado | Entra na família | RN-03, RN-04 |
| `POST /children/{id}/pairing-codes` | Responsável | Gera código de pareamento | RN-06 |
| `POST /pairing/redeem` | Sessão anônima | Vincula o dispositivo à criança | RN-06 |
| `POST /guardian-pin/verify` | Responsável | Valida o PIN para sair do modo criança | RN-07 |
| `POST /push-tokens` | Ambos | Registra o token do aparelho | RN-49, RN-50 |
| `POST /evidence/upload-url` | Criança | URL assinada para enviar a foto | RN-25 |
| `DELETE /family` | Responsável | Exclui a família e os dados | RNF-24 |
| `POST /jobs/generate-occurrences` | Agendador | Gera ocorrências | RN-12 |
| `POST /jobs/close-day` | Agendador | Marca não realizadas | RN-17 |
| `POST /jobs/daily-digest` | Agendador | Envia resumos | RN-49 |
| `GET /health` | Público | Verificação de disponibilidade | |

Rotas `/jobs/*` exigem um segredo próprio do agendador (`X-Jobs-Secret`). O agendador é o workflow `.github/workflows/scheduled-jobs.yml` do GitHub Actions, que chama `/jobs/generate-occurrences`, `/jobs/close-day` e `/jobs/daily-digest` nos horários definidos; os jobs são idempotentes, o que tolera atrasos do cron. O contrato é descrito em OpenAPI gerado a partir dos esquemas de validação; o cliente HTTP tipado em `packages/infrastructure` é gerado a partir dele.

### Transação de aprovação

```mermaid
sequenceDiagram
  participant C as Cliente
  participant API as API
  participant DB as Postgres
  participant Bus as Eventos
  participant G as gamificacao
  participant A as alertas

  C->>API: POST /approvals { occurrenceId, decision: APROVAR }
  API->>DB: BEGIN
  API->>DB: seleciona ocorrência com bloqueio
  alt estado não é ENVIADA
    API-->>C: 409 com o estado atual
  else
    API->>DB: status = APROVADA
    API->>DB: insere approval_log
    API->>DB: insere points_ledger (chave única por ocorrência)
    API->>DB: atualiza child_skill
    API->>DB: COMMIT
    API->>Bus: OcorrenciaAprovada
    Bus->>G: verifica conquistas
    Bus->>A: notifica a criança
    API-->>C: 200 com saldo e habilidade atualizados
  end
```

A restrição única em `points_ledger (reason, reference_id)` garante um único crédito por ocorrência, mesmo com requisições simultâneas (RN-30).

### Erros

Formato único de erro: `{ code, message, details? }`. `code` é estável (ex.: `SALDO_INSUFICIENTE`, `OCORRENCIA_JA_APROVADA`) e mapeado para textos amigáveis em `packages/i18n`. A API nunca devolve mensagens técnicas para a área da criança.

## Tarefas agendadas

| Tarefa | Frequência | O que faz |
|---|---|---|
| Gerar ocorrências | Diária | Cria ocorrências da semana corrente e da seguinte que ainda não existem (RN-12) |
| Fechar o dia | Diária, após a meia-noite no fuso da família | Marca `NAO_REALIZADA` (RN-17) e remove evidências com mais de 30 dias |
| Resumo diário | A cada hora | Envia o resumo aos responsáveis cujo horário escolhido caiu naquela hora (RN-49) |

As tarefas são idempotentes: executar duas vezes não duplica ocorrências nem resumos.

Todo push para responsável (ajuda e resumo diário) consulta o horário silencioso dele no fuso da família e, dentro da janela, é enviado sem som (RN-56). Se a consulta do horário ou o cálculo do fuso falhar, o push vai com som. No resumo diário, a falha de um destinatário não interrompe os demais e libera a reserva do dia para nova tentativa dentro da mesma hora.

O campo `sound` do push vale apenas no iOS. No Android o silêncio depende de o app mobile criar antes um canal de notificação sem som e de o envio indicar esse canal; a API ainda não envia `channelId`, porque o Android descarta a notificação cujo canal não existe no aparelho.

## Views de leitura

| View | Uso |
|---|---|
| `my_day` | Ocorrências e eventos escolares de uma criança em um dia, já ordenados por período, com o nível de apoio da tarefa |
| `weekly_panel` | Contagem por criança, dia e estado |
| `confirmation_queue` | Ocorrências `ENVIADA` da família, com dados da tarefa e da criança |
| `child_balance` | Saldo de pontos por criança |
| `child_progress` | Habilidades, níveis e conquistas |

As views respeitam o RLS das tabelas de origem.

## Testes

| Nível | Alvo |
|---|---|
| Unitário | Casos de uso da API com repositórios em memória |
| Integração | Rotas contra Supabase local: aprovação concorrente, idempotência, estorno |
| RLS | Suite SQL com duas famílias e os três papéis |
| Contrato | Cliente gerado em `packages/infrastructure` compilando contra o OpenAPI atual |

## Segurança

- Chave de serviço do Supabase apenas na API, nunca nos clientes.
- PIN do responsável e códigos de pareamento guardados como hash; limite de tentativas.
- Limite de requisições por usuário nas rotas de comando.
- Registros de log sem apelidos, e-mails ou conteúdo de tarefas.
