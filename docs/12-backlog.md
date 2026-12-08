# 12 – Backlog sugerido

Backlog dimensionado para um time de 3 a 4 pessoas, com mais de um mês de prazo. As histórias são pequenas (meta: até 2 dias cada) e organizadas em **trilhas** que mexem em pastas diferentes do monorepo, para evitar conflito.

## Trilhas e donos sugeridos

| Trilha | Prefixo | Pastas | Com 4 pessoas | Com 3 pessoas |
|---|---|---|---|---|
| Fundação | F | raiz, `packages/config`, CI | Todos na primeira semana | Todos |
| Núcleo | N | `packages/domain`, `packages/application` | Pessoa 1 | Pessoa 1 |
| Backend | B | `supabase/`, `apps/api`, `packages/infrastructure` | Pessoa 1 | Pessoa 1 |
| Design system | D | `packages/tokens`, `ui-contracts`, `icons`, `i18n`, `ui-web`, `ui-native` | Pessoa 2 | `ui-web` com a pessoa 2, `ui-native` com a pessoa 3 |
| Web | W | `apps/web` | Pessoa 3 | Pessoa 2 |
| Mobile | M | `apps/mobile` | Pessoa 4 | Pessoa 3 |
| Qualidade e entrega | Q | testes ponta a ponta, docs, vídeo | Rodízio | Rodízio |

## Regras para não haver conflito

1. Cada história altera apenas as pastas da sua trilha. Se precisar de algo de outra trilha, abre-se uma história lá.
2. O contrato vem primeiro: portas em `application`, contratos em `ui-contracts` e esquemas da API são definidos em histórias curtas no início de cada marco. Web e mobile desenvolvem contra repositórios em memória (N-11) enquanto o backend não está pronto.
3. Um módulo, uma pasta: telas de módulos diferentes nunca compartilham arquivo.
4. Migrations do banco são numeradas e criadas apenas pela trilha Backend.
5. Arquivos compartilhados sensíveis (`package.json` raiz, configuração do Turborepo, `container.ts`) só mudam em pull requests pequenos e dedicados.
6. Pull requests pequenos, com integração diária na branch principal.

## Marcos

| Marco | Objetivo | Critério de saída |
|---|---|---|
| M0 – Fundação | Monorepo, três aplicações no ar com "olá mundo", CI, tokens e tema | CI verde; web, API e build mobile publicados; troca de tema funcionando nas duas plataformas |
| M1 – Fatia vertical | Fluxo mínimo de ponta a ponta: criar conta, cadastrar criança, criar tarefa, ver Meu dia, concluir, aprovar | Fluxo demonstrável em web e mobile com backend real |
| M2 – Obrigatórios completos | Todos os RFs de prioridade M | Matriz de cobertura do briefing toda atendida |
| M3 – Diferenciais e polimento | Habilidades, conquistas, modo simples em todas as telas, offline, itens S e C escolhidos | Roteiro manual de acessibilidade executado e corrigido |
| M4 – Entrega | Testes ponta a ponta, dados de demonstração, README, vídeo | Repositório público, vídeo de até 15 min, links enviados |

Distribuição de tempo sugerida, a ajustar pelo time: M0 cerca de 15%, M1 25%, M2 30%, M3 20%, M4 10%.

```mermaid
flowchart LR
  M0["M0 Fundação"] --> M1["M1 Fatia vertical"] --> M2["M2 Obrigatórios"] --> M3["M3 Diferenciais"] --> M4["M4 Entrega"]
```

## Épico F – Fundação

| ID | História | Atende | Depende de | Aceite | Marco |
|---|---|---|---|---|---|
| F-01 | Criar monorepo com pnpm workspaces, Turborepo, TypeScript estrito, ESLint e Prettier compartilhados | RNF-13 | | `pnpm lint` e `pnpm typecheck` rodam na raiz | M0 |
| F-02 | Criar `apps/web` (Next.js) com rota inicial | RNF-11 | F-01 | Página inicial abre localmente | M0 |
| F-03 | Criar `apps/mobile` (Expo) e validar pnpm + Metro no monorepo importando um pacote local | RNF-12 | F-01 | App abre em aparelho importando `packages/tokens` | M0 |
| F-04 | Criar `apps/api` (Fastify) com `/health` e tratamento de erros padrão | RNF-32 | F-01 | `/health` responde; erro segue o formato único | M0 |
| F-05 | Configurar Supabase local, pasta `supabase/` e comando de migrations | RNF-20 | F-01 | Banco local sobe com um comando | M0 |
| F-06 | CI no GitHub Actions: lint, typecheck, testes e build do que foi afetado | RNF-17 | F-01 | Pull request com erro de tipo falha | M0 |
| F-07 | Regras de lint de fronteira entre pacotes e entre módulos | RNF-08, RNF-11 | F-02, F-03 | Importação proibida falha no CI | M0 |
| F-08 | CD: web, API e migrations a partir da branch principal; perfil de build no EAS | RNF-18 | F-02, F-03, F-04, F-05 | Merge publica web e API; build mobile gerado | M0 |
| F-09 | `CODEOWNERS`, modelo de pull request com definição de pronto, `.env.example` | RNF-19 | F-01 | Arquivos presentes; nenhum segredo versionado | M0 |

## Épico D – Design system

Histórias com sufixo `w` (web) e `n` (native) são independentes e podem ser feitas em paralelo.

| ID | História | Atende | Depende de | Aceite | Marco |
|---|---|---|---|---|---|
| D-01 | Tokens primitivos e semânticos; geração de variáveis CSS e objeto TypeScript | RNF-02, RNF-12 | F-01 | Uma fonte gera as duas saídas | M0 |
| D-02 | `resolveTheme` com todas as preferências e teste automático de contraste | RF-19 a RF-23 | D-01 | Testes cobrem as combinações; par abaixo do mínimo falha | M0 |
| D-03 | `ui-contracts`: contratos dos componentes base, ações e formulários | RNF-12 | F-01 | Tipos exportados | M0 |
| D-04 | `icons`: ícones de interface e de tarefas para web e native | RF-03, RF-13 | F-01 | Mesmo nome de ícone funciona nas duas plataformas | M0 |
| D-05 | `i18n`: estrutura de textos e chaves de acessibilidade | RNF-35, RNF-36 | F-01 | Textos consumidos por web e mobile | M0 |
| D-06w | Provedor de tema web com atributos `data-*` e leitura de cookie | RF-19 a RF-24 | D-02, F-02 | Sem flash de tema ao recarregar | M0 |
| D-06n | Provedor de tema native, carregamento das três fontes, leitura das preferências do sistema | RF-19 a RF-24 | D-02, F-03 | Tema muda sem reiniciar o app | M0 |
| D-07w / D-07n | Storybook com barra de preferências | RNF-16 | D-06w / D-06n | Alternar tema, contraste, fonte e movimento no catálogo | M0 |
| D-08w / D-08n | Componentes base: `Text`, `Heading`, `Icon`, `Avatar`, `Surface`, `Stack`, `Divider` | RNF-02 | D-03, D-06 | Histórias nos temas; texto escala nos 4 níveis | M1 |
| D-09w / D-09n | Ações: `Button`, `IconButton`, `HelpButton` | RNF-03, RNF-04 | D-08 | Alvo mínimo respeitado; foco visível | M1 |
| D-10w / D-10n | Formulários: `TextField`, `Select`, `Checkbox`, `Switch`, `SegmentedControl`, `Stepper`, `TimeField`, `IconPicker` | RF-13 | D-08 | Rótulo e erro anunciados por leitor de tela | M1 |
| D-11w / D-11n | Feedback: `Toast`, `Banner`, `Dialog`, `ProgressBar`, `Skeleton`, `EmptyState` | RNF-04 | D-08 | Mensagens anunciadas; diálogo prende e devolve o foco | M1 |
| D-12w / D-12n | Navegação: `TabBar`, `TopBar`, `ListItem` | RNF-12 | D-08 | Navegável por teclado e leitor de tela | M1 |
| D-13w / D-13n | Domínio 1: `TaskCard`, `TimelinePeriod`, `StatusPill`, `SchoolEventCard` | RF-03, RF-17 | D-08 | Estado com cor, ícone e texto | M1 |
| D-14w / D-14n | Domínio 2: `StepList`, `VisualTimer`, `ChoiceCard` | RF-04 a RF-06, RNF-06 | D-08 | Temporizador em passos com movimento reduzido | M2 |
| D-15w / D-15n | Domínio 3: `PointsBadge`, `SkillMeter`, `RewardCard` | RF-07, RF-08 | D-08 | Valores lidos corretamente pelo leitor de tela | M2 |
| D-16 | Sons e háptica: arquivos e tokens de retorno | RF-23, RNF-04 | D-02 | Desligar sons silencia tudo | M2 |
| D-17 | Variáveis no Figma sincronizadas com `packages/tokens` e protótipo dos fluxos principais | RNF-12 | D-01 | Protótipo navegável em modo padrão e simples | M1 |

## Épico N – Núcleo (domínio e casos de uso)

| ID | História | Atende | Depende de | Aceite | Marco |
|---|---|---|---|---|---|
| N-01 | Entidades e objetos de valor: família, criança, tarefa, ocorrência, `Pontos`, `Periodo`, `Recorrencia` | RNF-08 | F-01 | Testes de validação (RN-09, RN-11, RN-15) | M0 |
| N-02 | Máquina de estados da ocorrência | RN-16, RN-17 | N-01 | Transições inválidas retornam erro de domínio | M0 |
| N-03 | Estratégias de nível de confirmação | RN-25 a RN-27 | N-02 | Três níveis testados | M1 |
| N-04 | Cálculo de recorrência e geração de ocorrências (função pura) | RN-10, RN-12 | N-01 | Casos: única, diária, dias da semana, semanal | M1 |
| N-05 | Política de pontos, habilidades e conquistas | RN-32 a RN-37 | N-01 | Teste garante que nenhum caminho debita pontos por falha | M1 |
| N-06 | Portas e casos de uso de conta e crianças | RF-01, RF-02, RF-16 | N-01 | Testes com repositório em memória | M1 |
| N-07 | Portas e casos de uso de tarefas (CRUD) | RF-13 | N-01, N-04 | Editar não altera ocorrências concluídas | M1 |
| N-08 | Casos de uso de Meu dia e execução (iniciar, concluir etapa, enviar) | RF-03, RF-04, RF-06 | N-02, N-03 | Destaque segue RN-18; etapas em ordem | M1 |
| N-09 | Casos de uso de confirmação e painel | RF-11, RF-12 | N-02 | Lote com falha parcial retorna resultado por item | M1 |
| N-10 | Casos de uso de Eu escolho | RF-05 | N-08 | RN-22 a RN-24 testadas | M2 |
| N-11 | Repositórios em memória e dados de exemplo para web e mobile | RNF-09, RNF-14 | N-06 a N-09 | Aplicações rodam sem backend | M1 |
| N-12 | Casos de uso de loja e progresso | RF-07, RF-08, RF-14 | N-05 | Saldo insuficiente retorna erro de domínio | M2 |
| N-13 | Casos de uso de agenda escolar, ajuda e alertas | RF-09, RF-17, RF-18 | N-01 | RN-42 a RN-48 testadas | M2 |
| N-14 | Casos de uso de preferências | RF-19 a RF-24 | N-01 | Valores iniciais seguem RN-53 | M1 |
| N-15 | Casos de uso de convites e pareamento | RF-02, RF-15 | N-06 | RN-04 e RN-06 testadas | M2 |

## Épico B – Backend

| ID | História | Atende | Depende de | Aceite | Marco |
|---|---|---|---|---|---|
| B-01 | Schema e RLS: família, responsável, criança, preferências | RF-01, RF-16, RF-24, RNF-20 | F-05 | Teste com duas famílias isoladas | M1 |
| B-02 | Schema e RLS: tarefa, etapas, atribuição, categoria, habilidade, grupo de escolha, ocorrência | RF-13 | B-01 | Criança lê só o que lhe foi atribuído | M1 |
| B-03 | API: autenticação por JWT, contexto de família e papel, idempotência | RNF-21, RNF-31 | F-04, B-01 | Requisição sem token é recusada; repetição não duplica | M1 |
| B-04 | Spike e implementação do pareamento por sessão anônima; PIN do responsável | RF-02, RNF-22 | B-03 | Dispositivo pareado acessa só os dados da criança | M1 |
| B-05 | API de confirmação: iniciar, enviar, aprovar, devolver, lote; extrato de pontos | RF-12, RNF-26, RN-25 a RN-31 | B-02, B-03, N-03 | Aprovação concorrente gera um único crédito | M1 |
| B-06 | Adaptadores em `infrastructure`: conta, crianças, tarefas, ocorrências, cliente da API | RNF-10 | B-01, B-02, N-06 a N-09 | Mesmos testes dos repositórios em memória passam | M1 |
| B-07 | Geração de ocorrências e fechamento do dia (tarefas agendadas) | RN-12, RN-17 | B-02, N-04 | Executar duas vezes não duplica | M1 |
| B-08 | Views `my_day`, `weekly_panel`, `confirmation_queue` | RF-03, RF-11, RF-12 | B-02 | Views respeitam RLS | M1 |
| B-09 | Tempo real: canal por família e adaptador | RNF-30 | B-06 | Aprovação aparece no outro aparelho sem recarregar | M2 |
| B-10 | Gamificação: habilidades, conquistas, view `child_progress` | RF-07, RF-25, RF-29 | B-05, N-05 | Aprovação soma experiência conforme RN-35 | M2 |
| B-11 | Loja: schema, solicitar, entregar, cancelar com estorno | RF-08, RF-14 | B-05, N-12 | Cancelamento devolve os pontos | M2 |
| B-12 | Agenda escolar: schema, RLS, inclusão em `my_day` | RF-17 | B-08 | Evento aparece na linha do tempo | M2 |
| B-13 | Convites: criar, aceitar, cancelar | RF-15 | B-03, N-15 | Link usado ou vencido é recusado | M2 |
| B-14 | Ajuda: pedido, resposta, push imediato; registro de tokens de push | RF-09, RF-18 | B-03, N-13 | Responsável recebe push em aparelho real | M2 |
| B-15 | Resumo diário | RF-18, RN-49 | B-14 | Sem pendências, nada é enviado | M2 |
| B-16 | Escolha do dia (Eu escolho) | RF-05 | B-05, N-10 | Opções não escolhidas não viram "não realizadas" | M2 |
| B-17 | Evidência: bucket privado, URL assinada, limpeza após 30 dias | RF-26, RNF-23 | B-05 | Foto inacessível fora da família | M3 |
| B-18 | Exclusão da família e dos dados | RNF-24 | B-01 | Dados e arquivos removidos | M3 |
| B-19 | Adaptadores restantes em `infrastructure` (loja, agenda, ajuda, preferências, convites) | RNF-10 | B-10 a B-14 | Testes de integração passam | M2 |
| B-20 | Dados de demonstração (seed) | Entrega | B-11, B-12 | Um comando cria uma família de exemplo | M4 |

## Épicos W e M – Web e Mobile

Cada linha gera duas histórias independentes, uma em `apps/web` e outra em `apps/mobile`, feitas por pessoas diferentes. Ambas dependem das mesmas histórias de núcleo e de design system e podem começar com repositórios em memória (N-11).

| Web | Mobile | História | Atende | Depende de | Aceite | Marco |
|---|---|---|---|---|---|---|
| W-01 | M-01 | Composition root, provedores (consultas, tema, sessão), grupos de rota e proteção por área | RNF-09, RNF-11, RNF-25 | F-02 / F-03, D-06 | Área dos pais inacessível sem sessão | M1 |
| W-02 | M-02 | Cadastro, login, recuperação de senha, definição do PIN | RF-01, RF-10 | N-06, D-10 | Erros de formulário claros e anunciados | M1 |
| W-03 | M-03 | Gestão de crianças e tela "Quem está usando?" com modo criança e saída por PIN | RF-02, RF-16 | N-06, D-09 | Sair do modo criança exige PIN | M1 |
| W-04 | M-04 | Criar, editar e arquivar tarefas | RF-13 | N-07, D-10 | Todos os campos do briefing presentes | M1 |
| W-05 | M-05 | Meu dia com períodos e atividade em destaque | RF-03 | N-08, D-13 | Uma atividade em destaque por vez | M1 |
| W-06 | M-06 | Tarefa guiada com etapas, temporizador visual e modo foco | RF-04, RF-06 | N-08, D-14 | Sem navegação nem alertas durante o foco | M1 |
| W-07 | M-07 | Fila de confirmação: aprovar com 1 toque, em lote e devolver | RF-12 | N-09, D-11 | Lote com falha parcial mostra resultado por item | M1 |
| W-08 | M-08 | Painel da semana por filho | RF-11 | N-09, D-13 | Três estados visíveis por dia | M2 |
| W-09 | M-09 | Eu escolho: 1 entre 3 e ordem livre, com alternativa a arrastar | RF-05 | N-10, D-14 | Reordenar funciona por botões | M2 |
| W-10 | M-10 | Botão "Preciso de ajuda" e resposta do responsável | RF-09 | N-13 | Nenhum texto ou efeito punitivo | M2 |
| W-11 | M-11 | Experiências (pais) e Loja de trocas (criança) | RF-08, RF-14 | N-12, D-15 | Saldo insuficiente mostra quanto falta | M2 |
| W-12 | M-12 | Meu progresso: pontos, habilidades, conquistas | RF-07, RF-25, RF-29 | N-12, D-15 | Sem ranking nem comparação | M2 |
| W-13 | M-13 | Agenda escolar e eventos na linha do tempo | RF-17 | N-13, D-13 | Evento escolar distinguível de tarefa | M2 |
| W-14 | M-14 | Família: responsáveis, convites, histórico de aprovações | RF-15 | N-15 | Histórico mostra quem aprovou | M2 |
| W-15 | M-15 | Configurações de acessibilidade por perfil com pré-visualização | RF-19 a RF-24 | N-14, D-06 | Mudança aplicada na hora e mantida após reabrir | M2 |
| W-16 | M-16 | Parear dispositivo da criança | RF-02 | N-15, B-04 | Código vencido gera mensagem clara | M2 |
| W-17 | M-17 | Alertas: central de avisos em tempo real (web); push e lembretes locais (mobile) | RF-18 | N-13, B-14 | Pedido de ajuda chega em segundos | M2 |
| W-18 | M-18 | Variantes de modo simples em todas as telas | RF-22, RNF-05 | Telas correspondentes | Uma ação principal por tela | M3 |
| W-19 | M-19 | Envio de foto de evidência | RF-26 | B-17 | Tarefa de nível Evidência não é enviada sem foto | M3 |
| W-20 | | Página pública de apresentação | Entrega | D-08 | Explica o produto e leva ao cadastro | M3 |
| | M-20 | Offline: cache de Meu dia e fila de ações | RNF-29 | M-05, M-06 | Concluir tarefa em modo avião e sincronizar ao reconectar | M3 |

## Épico Q – Qualidade e entrega

| ID | História | Atende | Depende de | Aceite | Marco |
|---|---|---|---|---|---|
| Q-01 | Testes ponta a ponta web (Playwright + axe) da fatia vertical | RNF-15, RNF-16 | W-01 a W-07 | Rodam no CI | M2 |
| Q-02 | Testes ponta a ponta mobile (Maestro) da fatia vertical | RNF-15 | M-01 a M-07 | Roteiro executável localmente | M2 |
| Q-03 | Suite consolidada de testes de RLS | RNF-20 | B-01, B-02, B-11, B-12 | Todas as tabelas cobertas | M2 |
| Q-04 | Roteiro manual de acessibilidade (teclado, leitores de tela, zoom, combinações) e correções | RNF-01, RNF-07 | W-18, M-18 | Achados registrados e críticos corrigidos | M3 |
| Q-05 | Medição de desempenho e verificação de compatibilidade (navegadores, larguras de tela, Android e iOS), com ajustes | RNF-27, RNF-28, RNF-33, RNF-34 | M2 | Metas revisadas com números reais; web utilizável a 320 px | M3 |
| Q-06 | Ampliar testes ponta a ponta para loja, ajuda e convites | RNF-15 | W-11, W-10, W-14 | Rodam no CI | M3 |
| Q-07 | README da raiz: como rodar, arquitetura resumida, links para a documentação | Entrega | M3 | Pessoa nova roda o projeto seguindo o README | M4 |
| Q-08 | Ambiente de produção com dados de demonstração | Entrega | B-20 | Links públicos funcionando | M4 |
| Q-09 | Roteiro do vídeo (até 15 min) ligando cada decisão e feature aos requisitos | Entrega | M3 | Roteiro cronometrado | M4 |
| Q-10 | Gravação, edição e envio dos links na plataforma | Entrega | Q-09 | Repositório público conferido; arquivo `.txt` ou `.docx` enviado | M4 |

## Opcionais (prioridade C)

| ID | História | Atende | Trilha |
|---|---|---|---|
| X-01 | Importar agenda escolar de arquivo .ics | RF-28 | N, W, M |
| X-02 | Resumo semanal por criança com destaques positivos | RF-27 | B, W, M |
| X-03 | Push no navegador | RF-18 | B, W |
| X-04 | Sessão de teste com crianças e responsáveis | RNF-01 | Q |
| X-05 | Tarefas de preparação geradas a partir de prova ou entrega | RN-48 | N, W, M |

## Ordem sugerida do vídeo (apoio à Q-09)

1. Problema e proposta (1 min).
2. Área dos pais: tarefas, painel, fila de confirmação, vários responsáveis, agenda escolar (4 min).
3. Área da criança: Meu dia, tarefa guiada, modo foco, Eu escolho, ajuda, progresso, loja (4 min).
4. Personalização e acessibilidade ao vivo, em web e mobile (2 min).
5. Arquitetura: monorepo, Clean Architecture, design system, backend, decisões dos ADRs (3 min).
6. Testes, CI/CD e encerramento (1 min).
