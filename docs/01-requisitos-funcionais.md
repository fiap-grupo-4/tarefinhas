# 01 – Requisitos funcionais

Prioridade (MoSCoW): **M** = obrigatório no briefing, **S** = importante para atender os diferenciais pedidos, **C** = desejável se houver tempo.

A coluna "Briefing" indica o item do PDF que origina o requisito. Regras detalhadas estão em [03 – Regras de negócio](./03-regras-de-negocio.md) e os fluxos em [10 – Casos de uso](./10-casos-de-uso-e-fluxos.md).

## Acesso e conta

| ID | Requisito | Briefing | Prio |
|---|---|---|---|
| RF-01 | O responsável cria a conta da família com e-mail e senha e faz o login inicial em qualquer dispositivo. | 1 – "cadastro e login inicial deve ser feito por um responsável" | M |
| RF-02 | A criança acessa seu perfil sem credenciais próprias: o responsável abre o modo criança no dispositivo ou pareia o dispositivo da criança com um código temporário. Sair para a área dos pais exige PIN do responsável. | 1 (premissas P-01 e P-03) | M |
| RF-10 | Responsáveis entram com e-mail e senha, podem recuperar a senha e encerrar a sessão. | 2 – "entram com e-mail e senha" | M |

## Área da Criança

| ID | Requisito | Briefing | Prio |
|---|---|---|---|
| RF-03 | **Meu dia**: rotina em linha do tempo visual dividida em manhã, tarde e noite, com uma atividade em destaque por vez, ícones e fotos grandes. Inclui eventos escolares do dia. | 1 – Meu dia | M |
| RF-04 | **Tarefa guiada**: a tarefa abre em etapas sequenciais, com temporizador visual; a criança avança etapa a etapa e conclui ao final. | 1 – Tarefa guiada | M |
| RF-05 | **Eu escolho**: em tarefas configuradas pelos pais, a criança decide a ordem de execução ou escolhe 1 entre até 3 opções. | 1 – Eu escolho | M |
| RF-06 | **Modo foco**: tela sem distrações e sem notificações do app durante a atividade, com relógio visual do tempo restante. | 1 – Modo foco | M |
| RF-07 | **Meu progresso**: pontos, conquistas e nível de cada habilidade, com histórico recente. | 1 – Meu progresso | M |
| RF-08 | **Loja de trocas**: a criança vê as experiências cadastradas pela família, o custo em pontos e solicita a troca. | 1 – Loja de trocas | M |
| RF-09 | **Ajuda na tarefa**: botão "preciso de ajuda" avisa os responsáveis, sem perda de pontos nem registro negativo. | 1 – Ajuda na tarefa | M |
| RF-26 | Em tarefas com nível de confirmação "evidência", a criança anexa uma foto ao enviar. | 2 – "nível de confirmação exigido" | S |

## Área dos Pais

| ID | Requisito | Briefing | Prio |
|---|---|---|---|
| RF-11 | **Painel da semana**: visão por filho das ocorrências feitas, pendentes e aguardando confirmação, navegável por semana. | 2 – Painel da semana | M |
| RF-12 | **Fila de confirmação**: lista de tarefas enviadas pelos filhos; aprovação com 1 toque ou em lote; opção de devolver para nova tentativa com mensagem de incentivo. | 2 – Fila de confirmação | M |
| RF-13 | **CRUD de tarefas**: título, ícone, categoria, etapas (opcional), recorrência, horário, nível de confirmação exigido e valor em pontos; atribuição a uma ou mais crianças; configuração de "Eu escolho". | 2 – CRUD de tarefas | M |
| RF-14 | **Recompensas e experiências**: cadastro, edição e arquivamento de experiências com custo em pontos; confirmação da entrega das trocas solicitadas. | 2 – Recompensas e experiências | M |
| RF-15 | **Vários responsáveis**: convite de outro responsável por e-mail ou link, com as mesmas permissões; histórico de quem aprovou o quê. | 2 – Vários responsáveis | M |
| RF-16 | **Gestão de crianças**: cadastro, edição e arquivamento de múltiplos filhos (apelido, avatar, faixa escolar). | 2 – Gestão de crianças | M |
| RF-17 | **Agenda escolar**: cadastro de provas, entregas e eventos da escola por criança, exibidos na mesma linha do tempo das tarefas. | 2 – Agenda escolar | M |
| RF-18 | **Alertas úteis**: notificação resumida (pendências de confirmação, pedidos de ajuda, eventos escolares próximos), com horário configurável; pedidos de ajuda são avisados na hora. | 2 – Alertas úteis | M |
| RF-28 | Importar eventos escolares de um arquivo de calendário (.ics). | Diferencial "escola como carro-chefe" | C |
| RF-27 | Resumo semanal por criança com destaques positivos (habilidades que evoluíram). | Diferencial "visão rápida da semana" | C |

## Personalização (armazenada por perfil, configurada na área dos pais)

| ID | Requisito | Briefing | Prio |
|---|---|---|---|
| RF-19 | **Leitura**: tamanho da fonte em 4 níveis, multiplicando a escala definida no sistema operacional ou navegador. | 3 – Leitura | M |
| RF-20 | **Cores**: contraste padrão ou alto; tema claro ou escuro. | 3 – Cores | M |
| RF-21 | **Fonte**: fonte de leitura facilitada, com opção para dislexia. | 3 – Fonte | M |
| RF-22 | **Complexidade da interface**: modo simples (uma coisa por tela) ou padrão. | 3 – Complexidade | M |
| RF-23 | **Modo baixo estímulo**: movimento reduzido; sons ligados ou desligados. | 3 – Modo baixo estímulo | M |
| RF-24 | As preferências são salvas no backend por perfil (responsável e cada criança) e aplicadas em web e mobile ao abrir o perfil. | 3 – "Armazenar preferências" | M |

## Gamificação

| ID | Requisito | Briefing | Prio |
|---|---|---|---|
| RF-25 | Cada categoria de tarefa está ligada a uma habilidade; concluir tarefas aprovadas aumenta o nível de domínio da habilidade, independentemente do saldo de pontos. | Oportunidade "recompensa conectada a domínio de habilidade" | S |
| RF-29 | Conquistas por marcos positivos (primeira tarefa sozinho, semana com rotina completa, novo nível de habilidade). Nenhuma conquista é retirada. | 1 – Meu progresso; oportunidade "sem punição" | S |

## Matriz de cobertura do briefing

| Item do briefing | RFs |
|---|---|
| Área da Criança (7 telas) | RF-03 a RF-09 |
| Área dos Pais (8 itens) | RF-11 a RF-18 |
| Personalização (5 itens) | RF-19 a RF-24 |
| Cadastro/login pelo responsável | RF-01, RF-02, RF-10 |
| Oportunidades (sem punição, habilidade, acessibilidade, escola) | RF-09, RF-12, RF-25, RF-29, RF-19 a RF-24, RF-17, RF-28 |
