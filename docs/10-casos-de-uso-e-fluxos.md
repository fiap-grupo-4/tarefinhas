# 10 – Casos de uso e fluxos

Cada caso de uso referencia os requisitos ([01](./01-requisitos-funcionais.md)) e as regras ([03](./03-regras-de-negocio.md)). Os nomes em `código` são os casos de uso previstos em `packages/application`.

## Mapa de casos de uso

```mermaid
flowchart LR
  R(["Responsável"])
  C(["Criança"])
  S(["Agendador"])

  subgraph Conta
    UC01["UC-01 Criar conta da família"]
    UC02["UC-02 Cadastrar criança"]
    UC03["UC-03 Abrir perfil da criança"]
    UC12["UC-12 Convidar responsável"]
    UC14["UC-14 Ajustar preferências"]
  end
  subgraph Rotina
    UC04["UC-04 Ver Meu dia"]
    UC05["UC-05 Fazer tarefa guiada em modo foco"]
    UC06["UC-06 Escolher tarefa ou ordem"]
    UC07["UC-07 Pedir ajuda"]
    UC10["UC-10 Gerenciar tarefas"]
    UC13["UC-13 Gerenciar agenda escolar"]
  end
  subgraph Acompanhamento
    UC08["UC-08 Confirmar tarefas"]
    UC09["UC-09 Ver painel da semana"]
    UC15["UC-15 Receber alertas"]
  end
  subgraph Recompensa
    UC11["UC-11 Trocar pontos na loja"]
    UC16["UC-16 Ver meu progresso"]
    UC17["UC-17 Gerenciar experiências"]
  end

  R --> UC01
  R --> UC02
  R --> UC03
  R --> UC12
  R --> UC14
  R --> UC10
  R --> UC13
  R --> UC08
  R --> UC09
  R --> UC15
  R --> UC17
  C --> UC03
  C --> UC04
  C --> UC05
  C --> UC06
  C --> UC07
  C --> UC11
  C --> UC16
  S --> UC15
```

| UC | Nome | Ator | RFs | Caso de uso na aplicação |
|---|---|---|---|---|
| UC-01 | Criar conta da família | Responsável | RF-01, RF-10 | `CriarFamilia`, `Entrar` |
| UC-02 | Cadastrar criança | Responsável | RF-16 | `CadastrarCrianca` |
| UC-03 | Abrir perfil da criança | Responsável, criança | RF-02 | `AbrirModoCrianca`, `ParearDispositivo`, `SairDoModoCrianca` |
| UC-04 | Ver Meu dia | Criança | RF-03, RF-17 | `ObterMeuDia` |
| UC-05 | Fazer tarefa guiada em modo foco | Criança | RF-04, RF-06, RF-26 | `IniciarOcorrencia`, `ConcluirEtapa`, `EnviarOcorrencia` |
| UC-06 | Escolher tarefa ou ordem | Criança | RF-05 | `EscolherOpcao`, `ReordenarTarefas` |
| UC-07 | Pedir ajuda | Criança, responsável | RF-09 | `PedirAjuda`, `ResponderPedidoDeAjuda` |
| UC-08 | Confirmar tarefas | Responsável | RF-12, RF-15 | `ObterFilaDeConfirmacao`, `AprovarOcorrencias`, `DevolverOcorrencia` |
| UC-09 | Ver painel da semana | Responsável | RF-11 | `ObterPainelDaSemana` |
| UC-10 | Gerenciar tarefas | Responsável | RF-13 | `CriarTarefa`, `EditarTarefa`, `ArquivarTarefa` |
| UC-11 | Trocar pontos na loja | Criança, responsável | RF-08, RF-14 | `SolicitarTroca`, `EntregarTroca`, `CancelarTroca` |
| UC-12 | Convidar responsável | Responsável | RF-15 | `ConvidarResponsavel`, `AceitarConvite` |
| UC-13 | Gerenciar agenda escolar | Responsável | RF-17, RF-28 | `CriarEventoEscolar`, `ImportarAgenda` |
| UC-14 | Ajustar preferências | Responsável | RF-19 a RF-24 | `SalvarPreferencias`, `ObterPreferencias` |
| UC-15 | Receber alertas | Responsável, agendador | RF-18 | `EnviarResumoDiario`, `RegistrarDispositivo` |
| UC-16 | Ver meu progresso | Criança | RF-07, RF-25, RF-29 | `ObterProgresso` |
| UC-17 | Gerenciar experiências | Responsável | RF-14 | `CriarExperiencia`, `EditarExperiencia`, `ArquivarExperiencia` |

## Ciclo de vida da ocorrência

Regras: RN-16, RN-17, RN-25 a RN-30.

```mermaid
stateDiagram-v2
  [*] --> PENDENTE: ocorrência gerada
  PENDENTE --> EM_ANDAMENTO: criança inicia
  EM_ANDAMENTO --> APROVADA: envia, nível Confiança
  EM_ANDAMENTO --> ENVIADA: envia, nível Responsável ou Evidência
  ENVIADA --> APROVADA: responsável aprova
  ENVIADA --> DEVOLVIDA: responsável devolve com orientação
  DEVOLVIDA --> EM_ANDAMENTO: criança tenta de novo
  PENDENTE --> NAO_REALIZADA: fim do dia
  EM_ANDAMENTO --> NAO_REALIZADA: fim do dia
  DEVOLVIDA --> NAO_REALIZADA: fim do dia
  APROVADA --> [*]
  NAO_REALIZADA --> [*]
```

Pontos são creditados somente na entrada em `APROVADA`. Nenhuma transição debita pontos. Uma ocorrência `ENVIADA` permanece na fila mesmo após o fim do dia.

## UC-01 e UC-02 – Criar conta da família e cadastrar criança

```mermaid
sequenceDiagram
  actor R as Responsável
  participant App as App (web ou mobile)
  participant Auth as Supabase Auth
  participant DB as Postgres

  R->>App: informa nome, e-mail, senha e aceita o termo de consentimento
  App->>Auth: cadastro
  Auth-->>App: sessão
  App->>DB: cria família e perfil de responsável
  App->>R: pede a definição do PIN de 4 dígitos
  R->>App: define o PIN
  App->>R: "Vamos cadastrar a primeira criança"
  R->>App: apelido, avatar, faixa escolar
  App->>DB: cria criança com preferências padrão
  App->>R: sugere ajustar acessibilidade e criar a primeira tarefa
```

Fluxos alternativos: e-mail já cadastrado (oferece entrar ou recuperar senha); senha fraca (mensagem ao lado do campo).

## UC-03 – Abrir perfil da criança

```mermaid
flowchart TB
  A["Responsável autenticado"] --> B{"Em qual aparelho a criança vai usar?"}
  B -->|"neste aparelho"| C["Escolhe o perfil em Quem está usando?"]
  C --> D["Modo criança ativo: só a área da criança"]
  D --> E{"Tentou sair para a área dos pais?"}
  E -->|"sim"| F["Pede o PIN do responsável"]
  F -->|"PIN correto"| G["Área dos pais"]
  F -->|"PIN incorreto"| D
  B -->|"no aparelho da criança"| H["Gera código de 6 dígitos, válido por 10 min"]
  H --> I["Criança ou responsável digita o código no outro aparelho"]
  I --> J{"Código válido?"}
  J -->|"sim"| K["Aparelho pareado: abre direto em Meu dia"]
  J -->|"não"| L["Mensagem clara e opção de gerar novo código"]
```

Regras: RN-06, RN-07. Sequência técnica do pareamento em [07 – Arquitetura backend](./07-arquitetura-backend.md).

## UC-04 – Ver Meu dia

```mermaid
flowchart TB
  A["Abrir Meu dia"] --> B["Carrega ocorrências e eventos escolares do dia"]
  B --> C["Agrupa em manhã, tarde e noite"]
  C --> D{"Há atividade não concluída no período atual?"}
  D -->|"sim"| E["Destaca a primeira, com ícone ou foto grande"]
  D -->|"não"| F{"Há atividades nos próximos períodos?"}
  F -->|"sim"| G["Mostra pausa: Tudo certo por agora. Depois vem..."]
  F -->|"não"| H["Mostra celebração do dia e atalho para Meu progresso"]
  E --> I{"A atividade pertence a um grupo de escolha sem escolha feita?"}
  I -->|"sim"| J["Mostra Eu escolho (UC-06)"]
  I -->|"não"| K["Botão Começar (UC-05) e Preciso de ajuda (UC-07)"]
```

Regras: RN-11, RN-18, RN-47. No modo simples, apenas a atividade em destaque é exibida.

## UC-05 – Fazer tarefa guiada em modo foco

```mermaid
sequenceDiagram
  actor C as Criança
  participant App as App
  participant UC as Casos de uso
  participant API as API Node.js

  C->>App: toca em Começar
  App->>UC: IniciarOcorrencia
  UC->>API: POST /occurrences/{id}/start
  App->>C: entra no modo foco: etapa 1 e relógio visual
  loop para cada etapa
    C->>App: Fiz esta etapa
    App->>UC: ConcluirEtapa
    App->>C: feedback e próxima etapa
  end
  opt tempo acabou
    App->>C: Quer mais um tempinho ou ajuda?
  end
  opt nível Evidência
    App->>C: pede uma foto
    C->>App: tira a foto
  end
  C->>App: Terminei
  App->>UC: EnviarOcorrencia
  UC->>API: POST /occurrences/{id}/submit
  alt nível Confiança
    API-->>App: APROVADA, pontos e habilidade atualizados
    App->>C: celebração e pontos ganhos
  else nível Responsável ou Evidência
    API-->>App: ENVIADA
    App->>C: Enviado! Aguardando confirmação
  end
  App->>C: sai do modo foco e volta para Meu dia
```

Regras: RN-19 a RN-21, RN-25 a RN-27. Sem conexão no mobile, as ações entram na fila offline (ver [06 – Arquitetura mobile](./06-arquitetura-mobile.md)).

## UC-06 – Eu escolho

```mermaid
flowchart TB
  A["Meu dia encontra tarefas com escolha"] --> B{"Tipo de escolha"}
  B -->|"1 entre até 3"| C["Mostra as opções definidas pelos pais"]
  C --> D["Criança escolhe uma"]
  D --> E["Opção escolhida entra no Meu dia; as outras ficam ocultas hoje"]
  E --> F{"Quer trocar antes de começar?"}
  F -->|"sim"| C
  F -->|"não"| G["Segue para a tarefa (UC-05)"]
  B -->|"ordem livre"| H["Mostra as tarefas do período"]
  H --> I["Criança reordena arrastando ou com botões subir e descer"]
  I --> J["Nova ordem define a atividade em destaque"]
```

Regras: RN-22 a RN-24.

## UC-07 – Pedir ajuda

```mermaid
sequenceDiagram
  actor C as Criança
  participant App as App da criança
  participant API as API Node.js
  participant Push as Push
  actor R as Responsáveis

  C->>App: toca em Preciso de ajuda
  App->>API: POST /occurrences/{id}/help
  API->>Push: notifica todos os responsáveis
  App->>C: Avisamos sua família. Pode continuar tentando ou esperar
  Push-->>R: "Theo pediu ajuda em Lição de matemática"
  R->>API: POST /help-requests/{id}/answer (estou indo)
  API-->>App: atualização em tempo real
  App->>C: "Papai está indo te ajudar"
  R->>API: POST /help-requests/{id}/answer (resolvido)
```

Regras: RN-42 a RN-45. A tarefa continua no mesmo estado e os pontos não mudam.

## UC-08 – Confirmar tarefas (individual e em lote)

```mermaid
flowchart TB
  A["Responsável abre a Fila de confirmação"] --> B["Lista ocorrências ENVIADAS, por criança, com evidência quando houver"]
  B --> C{"Ação"}
  C -->|"aprovar uma, 1 toque"| D["POST /approvals"]
  C -->|"selecionar várias ou Aprovar todas"| E["POST /approvals/batch"]
  C -->|"devolver"| F["Escreve orientação curta e positiva"]
  F --> G["POST /approvals com decisão DEVOLVER"]
  D --> H["Credita pontos, soma habilidade, registra quem aprovou"]
  E --> I{"Todos os itens deram certo?"}
  I -->|"sim"| H
  I -->|"alguns já tratados por outro responsável"| J["Informa quais já estavam resolvidos, sem erro"]
  J --> H
  G --> K["Ocorrência volta ao Meu dia como Vamos tentar de novo"]
  H --> L["Feedback de sucesso ao responsável"]
  H --> M["Criança é avisada, fora do modo foco"]
```

Regras: RN-28 a RN-31. Uma aprovação enviada não é revertida.

## UC-09 – Ver painel da semana

```mermaid
flowchart LR
  A["Abrir Painel"] --> B["Seleciona semana, padrão: atual"]
  B --> C["Consulta weekly_panel por criança"]
  C --> D["Para cada criança: feitas, pendentes, aguardando confirmação por dia"]
  D --> E{"Toque em"}
  E -->|"aguardando"| F["Fila de confirmação filtrada"]
  E -->|"um dia"| G["Detalhe do dia da criança, com eventos escolares"]
  E -->|"outra semana"| B
```

Regras: RN-17 (não feitas aparecem sem tom negativo).

## UC-10 – Gerenciar tarefas

```mermaid
flowchart TB
  A["Nova tarefa"] --> B["Título, ícone, categoria"]
  B --> C["Para quem: uma ou mais crianças"]
  C --> D["Quando: recorrência, período ou horário"]
  D --> E{"Tem etapas?"}
  E -->|"sim"| F["Adiciona etapas e tempo sugerido"]
  E -->|"não"| G["Tempo sugerido, opcional"]
  F --> H["Nível de confirmação: Confiança, Responsável ou Evidência"]
  G --> H
  H --> I["Pontos de 0 a 100"]
  I --> J{"Eu escolho?"}
  J -->|"ordem livre"| K["Marca como ordem livre"]
  J -->|"grupo de escolha"| L["Associa a um grupo de 2 ou 3 opções"]
  J -->|"não"| M["Salvar"]
  K --> M
  L --> M
  M --> N["Gera ocorrências da semana atual e da seguinte"]
```

Editar altera apenas ocorrências futuras não iniciadas (RN-13). Excluir arquiva (RN-14). Regras: RN-09 a RN-15.

## UC-11 – Trocar pontos na loja

```mermaid
sequenceDiagram
  actor C as Criança
  participant App as App
  participant API as API Node.js
  actor R as Responsável

  C->>App: abre a Loja
  App->>C: experiências, custo, saldo e quanto falta para cada uma
  C->>App: Quero trocar
  App->>C: confirma: Trocar 80 pontos por Escolher o filme?
  C->>App: confirma
  App->>API: POST /redemptions
  alt saldo suficiente
    API-->>App: SOLICITADA, novo saldo
    App->>C: Pedido feito! Combine com sua família quando vai ser
  else saldo insuficiente
    API-->>App: SALDO_INSUFICIENTE
    App->>C: Faltam 15 pontos. Você está quase lá
  end
  R->>App: vê trocas a entregar
  alt entrega
    R->>API: POST /redemptions/{id}/deliver
  else cancela
    R->>API: POST /redemptions/{id}/cancel
    API-->>App: pontos devolvidos à criança
  end
```

Regras: RN-38 a RN-41.

## UC-12 – Convidar responsável

```mermaid
sequenceDiagram
  actor R1 as Responsável
  participant App as App
  participant API as API Node.js
  actor R2 as Convidado

  R1->>App: informa o e-mail do convidado
  App->>API: POST /invites
  API-->>App: link de uso único, válido por 7 dias
  App->>R1: enviar por e-mail ou compartilhar o link
  R2->>App: abre o link
  alt ainda não tem conta
    R2->>App: cria conta com e-mail e senha
  else já tem conta
    R2->>App: entra
  end
  App->>API: POST /invites/{token}/accept
  API-->>App: convidado entra na família com as mesmas permissões
  App->>R1: aviso: novo responsável na família
```

Regras: RN-03 a RN-05. O histórico de aprovações mostra o nome de quem decidiu cada item (RN-31).

## UC-13 – Gerenciar agenda escolar

```mermaid
flowchart TB
  A["Agenda escolar"] --> B{"Como adicionar?"}
  B -->|"manual"| C["Tipo: prova, entrega ou evento; título; data; horário; criança"]
  B -->|"importar .ics, opcional"| D["Lê o arquivo e mostra os eventos para revisão"]
  D --> C
  C --> E["Salvar"]
  E --> F{"Prova ou entrega?"}
  F -->|"sim"| G["Oferece criar tarefas de preparação nos dias anteriores"]
  F -->|"não"| H["Evento aparece no Meu dia e no Painel"]
  G --> H
```

Regras: RN-46 a RN-48.

## UC-14 – Ajustar preferências

```mermaid
flowchart TB
  A["Área dos pais: Configurações"] --> B["Escolhe o perfil: o próprio ou uma criança"]
  B --> C["Ajusta fonte, contraste, tema, família de fonte, complexidade, movimento e sons"]
  C --> D["Pré-visualização atualiza na hora"]
  D --> E{"Salvar?"}
  E -->|"sim"| F["Grava no backend e no cache local"]
  F --> G["Outros aparelhos do perfil recebem a mudança em tempo real"]
  E -->|"não"| H["Descarta e volta ao que estava"]
```

Regras: RN-52 a RN-54. Aplicação técnica em [09 – Acessibilidade](./09-acessibilidade.md).

## UC-15 – Receber alertas

```mermaid
flowchart TB
  A["Agendador, a cada hora"] --> B["Seleciona responsáveis com resumo marcado para esta hora"]
  B --> C{"Há pendências de confirmação, trocas a entregar ou eventos escolares em 2 dias?"}
  C -->|"não"| D["Não envia"]
  C -->|"sim"| E["Monta um resumo único por responsável"]
  E --> F["Envia push e registra para exibir no app"]
  G["Pedido de ajuda"] --> H["Push imediato aos responsáveis"]
```

Regras: RN-49 a RN-51.

## UC-16 – Ver meu progresso

```mermaid
flowchart LR
  A["Abrir Meu progresso"] --> B["Saldo de pontos"]
  A --> C["Habilidades: nível atual e quanto falta para o próximo"]
  A --> D["Conquistas obtidas e próximas"]
  A --> E["Últimos dias: atividades concluídas"]
  C --> F["Toque em uma habilidade mostra as tarefas que a desenvolvem"]
```

Regras: RN-32 a RN-37. Não há comparação entre irmãos nem ranking.

## UC-17 – Gerenciar experiências

Fluxo de cadastro simples: título, ícone, custo em pontos; editar; arquivar. Regras: RN-38, RN-41. A tela também lista as trocas solicitadas a entregar (UC-11).
