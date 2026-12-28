# 03 – Regras de negócio

Princípio que orienta todas as regras: **nada pune**. O produto usa consequências lógicas e motivação interna (inspiração Montessori): a criança não perde o que conquistou, e o que não deu certo vira nova tentativa.

Valores numéricos (limites, limiares) são propostas iniciais e ficam em configuração, não em código espalhado.

## Família e acesso

| ID | Regra |
|---|---|
| RN-01 | Toda informação pertence a uma família. Um responsável enxerga apenas a família de que participa. |
| RN-02 | A conta é criada por um responsável, que se torna o primeiro membro da família. |
| RN-03 | Todos os responsáveis têm as mesmas permissões. Não há hierarquia entre eles. |
| RN-04 | Convite para outro responsável é um link de uso único, válido por 7 dias, e pode ser cancelado antes do aceite. |
| RN-05 | Uma família deve manter pelo menos um responsável. O último não pode sair sem excluir a família. |
| RN-06 | A criança não tem e-mail nem senha. Seu perfil é aberto pelo modo criança ou por pareamento de dispositivo com código de 6 dígitos válido por 10 minutos. |
| RN-07 | Sair do modo criança exige o PIN do responsável (4 dígitos, definido no cadastro). O modo pertence à família que o ligou: fica suspenso enquanto ninguém ou outra conta está conectada, volta quando qualquer responsável dela entra (inclusive depois de recuperar a senha) e só termina com o PIN ou com a exclusão da família. Sem PIN definido, o modo criança não abre. |
| RN-08 | Arquivar uma criança oculta o perfil e interrompe a geração de ocorrências, mas preserva o histórico. |

## Tarefas e ocorrências

| ID | Regra |
|---|---|
| RN-09 | Uma tarefa tem obrigatoriamente: título, ícone, categoria, recorrência, período ou horário, nível de confirmação e valor em pontos. Etapas são opcionais. |
| RN-10 | Recorrências aceitas: única, diária, dias da semana selecionados, semanal. |
| RN-11 | Uma tarefa sem horário exato é posicionada pelo período: manhã (até 11h59), tarde (12h00 a 17h59), noite (a partir de 18h00). |
| RN-12 | Para cada criança atribuída e cada dia previsto na recorrência, o sistema gera uma ocorrência. Ocorrências são geradas para a semana corrente e a seguinte. |
| RN-13 | Editar uma tarefa altera apenas ocorrências futuras ainda não iniciadas. Ocorrências concluídas mantêm título e pontos da época. |
| RN-14 | Excluir uma tarefa a arquiva: remove ocorrências futuras não iniciadas e preserva o histórico. |
| RN-15 | Valor em pontos por tarefa: inteiro de 0 a 100. |
| RN-16 | Estados da ocorrência: `PENDENTE`, `EM_ANDAMENTO`, `ENVIADA`, `APROVADA`, `DEVOLVIDA`, `NAO_REALIZADA`. Transições no diagrama de estados em [10 – Casos de uso](./10-casos-de-uso-e-fluxos.md#ciclo-de-vida-da-ocorrência). |
| RN-17 | Ocorrência não concluída até o fim do dia vira `NAO_REALIZADA`. Isso não retira pontos, não gera aviso negativo para a criança e aparece para os pais apenas como "não feita". |
| RN-18 | "Meu dia" destaca uma ocorrência por vez: a primeira não concluída do período atual, na ordem de horário (ou na ordem definida pela criança, RN-22). |

## Tarefa guiada e modo foco

| ID | Regra |
|---|---|
| RN-19 | Se a tarefa tem etapas, a criança conclui uma etapa por vez, na ordem. Só é possível enviar a tarefa depois da última etapa. |
| RN-20 | O temporizador é um apoio visual. Quando o tempo acaba, a criança é convidada a continuar ou pedir ajuda; a tarefa não é cancelada e os pontos não mudam. |
| RN-21 | No modo foco o app não exibe notificações próprias nem navegação secundária. Sair do modo foco pausa o temporizador e mantém o progresso das etapas. |

## Eu escolho

| ID | Regra |
|---|---|
| RN-22 | Tarefas marcadas como "ordem livre" no mesmo período podem ser reordenadas pela criança no dia. |
| RN-23 | Um grupo de escolha contém 2 ou 3 tarefas definidas pelos pais. A criança escolhe 1; as demais ficam ocultas naquele dia e não contam como não realizadas. |
| RN-24 | A escolha pode ser trocada enquanto a ocorrência escolhida estiver `PENDENTE`. |

## Confirmação

| ID | Regra |
|---|---|
| RN-25 | Níveis de confirmação: **Confiança** (a conclusão da criança já aprova), **Responsável** (precisa de aprovação), **Evidência** (precisa de foto e de aprovação). |
| RN-26 | No nível Confiança a ocorrência passa direto a `APROVADA` e os pontos são creditados na hora. |
| RN-27 | Nos níveis Responsável e Evidência a ocorrência fica `ENVIADA` e entra na fila de confirmação. Os pontos só são creditados na aprovação. |
| RN-28 | Qualquer responsável pode aprovar, individualmente ou em lote. A aprovação em lote aplica a mesma regra a cada item; falha em um item não impede os demais. |
| RN-29 | Devolver uma tarefa exige uma mensagem curta de orientação. A ocorrência vira `DEVOLVIDA`, volta para "Meu dia" como "vamos tentar de novo" e não desconta pontos. |
| RN-30 | Uma ocorrência só pode ser aprovada uma vez. Aprovações simultâneas de dois responsáveis resultam em um único crédito (idempotência). |
| RN-31 | Toda aprovação ou devolução registra responsável, data e hora. O registro não pode ser editado nem apagado. |

## Pontos, habilidades e conquistas

| ID | Regra |
|---|---|
| RN-32 | O saldo de pontos é a soma do extrato da criança. O extrato só recebe inserções: crédito por aprovação e débito por troca. |
| RN-33 | Não existe débito de pontos por tarefa não feita, devolvida ou atrasada. O saldo nunca fica negativo. |
| RN-34 | Cada categoria de tarefa pertence a uma habilidade (padrão: Autocuidado, Organização, Estudo, Colaboração em casa, Bem-estar). |
| RN-35 | Cada ocorrência aprovada soma 1 de experiência na habilidade da categoria, independentemente do valor em pontos. Tarefas concluídas sem pedido de ajuda e no nível Confiança somam 2, por indicarem autonomia. |
| RN-36 | Níveis de habilidade: Explorando (0), Praticando (5), Dominando (15), Ensinando (30). Trocar pontos na loja não reduz o nível. |
| RN-37 | Conquistas são concedidas por marcos positivos e nunca são retiradas. Não há sequência ("streak") que zera ao falhar; contam-se dias acumulados. |

## Loja de trocas

| ID | Regra |
|---|---|
| RN-38 | Experiências são cadastradas pela família, com título, ícone e custo em pontos (inteiro maior que zero). |
| RN-39 | A criança só pode solicitar a troca se o saldo for igual ou maior que o custo. O débito ocorre na solicitação. |
| RN-40 | A troca fica `SOLICITADA` até um responsável marcar como `ENTREGUE`. Se o responsável cancelar, os pontos são devolvidos integralmente. |
| RN-41 | Arquivar uma experiência a retira da loja, sem afetar trocas já solicitadas. |

## Ajuda na tarefa

| ID | Regra |
|---|---|
| RN-42 | "Preciso de ajuda" pode ser acionado em qualquer ocorrência `PENDENTE`, `EM_ANDAMENTO` ou `DEVOLVIDA`. |
| RN-43 | O pedido notifica todos os responsáveis imediatamente e fica aberto até um deles marcar "estou indo" ou "resolvido". |
| RN-44 | Pedir ajuda não altera pontos e não gera conquista negativa. O único efeito é o descrito em RN-35 (experiência 1 em vez de 2). |
| RN-45 | Só pode existir um pedido de ajuda aberto por ocorrência. |

## Agenda escolar

| ID | Regra |
|---|---|
| RN-46 | Evento escolar tem tipo (prova, entrega, evento), título, data, horário opcional e criança. |
| RN-47 | Eventos escolares aparecem na linha do tempo junto das tarefas, com identificação visual própria, e não valem pontos. |
| RN-48 | Ao criar prova ou entrega, o responsável pode gerar tarefas de preparação vinculadas (ex.: "revisar matéria"), que seguem as regras normais de tarefa. |

## Alertas

| ID | Regra |
|---|---|
| RN-49 | Cada responsável recebe no máximo um resumo por dia, no horário que escolher, com: itens na fila de confirmação, trocas a entregar e eventos escolares dos próximos 2 dias. Sem conteúdo, o resumo não é enviado. O horário é sempre uma hora cheia (a tarefa agendada roda a cada hora) e pode ser desligado; cada responsável altera apenas o próprio. |
| RN-50 | Notificações imediatas existem apenas para pedido de ajuda (responsáveis) e para aprovação ou devolução (criança, fora do modo foco). |
| RN-51 | A criança recebe lembrete da próxima atividade apenas se a família ativar; no modo baixo estímulo os lembretes são silenciosos. |

## Preferências

| ID | Regra |
|---|---|
| RN-52 | Preferências de acessibilidade são guardadas por perfil (cada responsável e cada criança) e editadas apenas na área dos pais. |
| RN-53 | Na primeira abertura, o tema e o movimento reduzido seguem a configuração do sistema; depois prevalece a preferência salva. |
| RN-54 | O tamanho de fonte escolhido multiplica a escala do sistema, nunca a substitui. |
| RN-55 | O perfil também guarda: ler em voz alta (desligado por padrão), ocultar o relógio (desligado por padrão), apoio padrão (`FULL`, `MILESTONES` ou `TASK_ONLY`; padrão `FULL`) e horário silencioso (início e fim em HH:MM, ou nenhum; padrão nenhum). |
| RN-56 | Push enviado a um responsável dentro do horário silencioso dele, no fuso da família, chega sem som. A janela inclui o início, exclui o fim e pode atravessar a meia-noite. A notificação dentro do app é criada na hora, inclusive em pedido de ajuda. O envio sem som vale no iOS; no Android depende de o app mobile criar antes um canal silencioso. |
| RN-57 | Cada tarefa tem um nível de apoio (`FULL`, `MILESTONES` ou `TASK_ONLY`; padrão `FULL`). |
