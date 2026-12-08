# 02 – Requisitos não funcionais

Os números-alvo abaixo são metas propostas para o time, não medições. Devem ser revisados após as primeiras medições reais.

## Acessibilidade

| ID | Requisito | Briefing |
|---|---|---|
| RNF-01 | Atender WCAG 2.2 nível AA na web e as diretrizes equivalentes de acessibilidade em iOS e Android. | Acessibilidade |
| RNF-02 | Ajustes reais de legibilidade: tamanho de fonte, contraste e espaçamento mudam por preferência, sem quebrar layout até 200% de zoom. | "Ajustes reais de legibilidade" |
| RNF-03 | Áreas clicáveis de no mínimo 48x48 dp/px; 56 na área da criança. | "Botões e áreas clicáveis ampliadas" |
| RNF-04 | Toda ação gera feedback claro em pelo menos dois canais (visual + texto; som e vibração opcionais). | "Feedback claro após cada ação" |
| RNF-05 | Modo simples limita cada tela a uma ação principal. | "Redução de complexidade visual" |
| RNF-06 | Animações curtas e suaves, desligáveis pelo modo baixo estímulo e pela preferência do sistema (movimento reduzido). | "Animações suaves e controláveis" |
| RNF-07 | Compatível com leitores de tela (VoiceOver, TalkBack, NVDA) e navegação completa por teclado na web. | Acessibilidade digital |

## Arquitetura e manutenção

| ID | Requisito | Briefing |
|---|---|---|
| RNF-08 | Camada de domínio isolada, sem dependência de framework, UI ou SDK. | Clean Architecture |
| RNF-09 | Casos de uso independentes de UI, reutilizados por web e mobile. | Clean Architecture |
| RNF-10 | Adaptadores e interfaces (portas) explícitos para dados, notificações, armazenamento e relógio. | Clean Architecture |
| RNF-11 | Separação clara entre módulos (painel, tarefas, perfil, configurações e demais); um módulo só acessa outro por sua API pública. | Arquitetura |
| RNF-12 | Web e mobile mantêm coerência visual e cognitiva: mesmos tokens, mesmos nomes, mesma ordem de fluxos. | Desenvolvimento Mobile |
| RNF-13 | TypeScript em modo estrito em todos os pacotes; lint e formatação automáticos. | Boas práticas |

## Qualidade, testes e entrega

| ID | Requisito | Briefing |
|---|---|---|
| RNF-14 | Testes unitários de domínio e casos de uso com meta de 80% de cobertura nesses pacotes. | Testes |
| RNF-15 | Testes de componentes (Testing Library) nas telas críticas e testes ponta a ponta nos fluxos principais (Playwright na web; Maestro no mobile). | Testes |
| RNF-16 | Verificação automática de acessibilidade no CI (axe nos testes web; regras de lint de acessibilidade em web e React Native). | Testes, Acessibilidade |
| RNF-17 | CI em cada pull request: lint, typecheck, testes e build apenas do que foi afetado. | CI/CD |
| RNF-18 | CD: deploy automático da web e da API a partir da branch principal; build mobile por EAS com distribuição interna. | CI/CD |
| RNF-19 | Repositório público, sem segredos versionados; variáveis documentadas em `.env.example`. | Entregável |

## Segurança e privacidade

| ID | Requisito |
|---|---|
| RNF-20 | Isolamento por família: nenhum usuário lê ou altera dados de outra família (Row Level Security no banco + checagem na API). |
| RNF-21 | Operações que alteram pontos, aprovações, trocas e convites são executadas apenas no servidor. |
| RNF-22 | Sessão da criança tem escopo restrito: não aprova tarefas, não edita tarefas nem recompensas, não acessa configurações da família. |
| RNF-23 | Minimização de dados de menores (apelido e avatar; sem nome completo, documento ou localização). Fotos de evidência em armazenamento privado, com URL assinada e exclusão após 30 dias. |
| RNF-24 | Consentimento explícito do responsável no cadastro e opção de excluir a conta e os dados da família. |
| RNF-25 | Tráfego somente por HTTPS; tokens guardados em armazenamento seguro no mobile e em cookie `HttpOnly` na web. |
| RNF-26 | Histórico de aprovações imutável (somente inserção). |

## Desempenho e confiabilidade

| ID | Requisito |
|---|---|
| RNF-27 | Web: LCP abaixo de 2,5 s e INP abaixo de 200 ms nas telas principais em rede 4G (meta). |
| RNF-28 | Mobile: abertura até "Meu dia" em menos de 3 s em aparelho intermediário (meta); listas virtualizadas. |
| RNF-29 | "Meu dia" e a tarefa em andamento funcionam sem conexão no mobile; ações são enfileiradas e sincronizadas ao reconectar. |
| RNF-30 | Atualizações relevantes (envio de tarefa, aprovação, pedido de ajuda) chegam aos outros dispositivos da família em até 5 s quando online (meta). |
| RNF-31 | Operações de pontuação são idempotentes: repetir a mesma requisição não credita nem debita duas vezes. |
| RNF-32 | Erros são registrados com contexto (sem dados pessoais) e a interface sempre mostra uma mensagem compreensível com caminho de recuperação. |

## Compatibilidade e idioma

| ID | Requisito |
|---|---|
| RNF-33 | Web responsiva de 320 px a desktop; últimas duas versões de Chrome, Edge, Safari e Firefox. |
| RNF-34 | Mobile: Android e iOS nas versões suportadas pelo SDK do Expo adotado. |
| RNF-35 | Interface em português do Brasil, com textos centralizados em arquivos de tradução para permitir outros idiomas. |
| RNF-36 | Linguagem simples e positiva na área da criança; nenhum texto punitivo. |
