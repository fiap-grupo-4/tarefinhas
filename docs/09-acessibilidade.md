# 09 – Estratégia de acessibilidade

Acessibilidade é um dos diferenciais pedidos no briefing ("um app que entende e auxilia nessas especificidades") e um critério de avaliação. A estratégia tem quatro frentes: preferências por perfil, componentes acessíveis por construção, desenho de conteúdo e fluxo, e verificação contínua.

Referência adotada: WCAG 2.2 nível AA na web e as diretrizes de acessibilidade de iOS e Android no mobile (RNF-01).

## 1. Para quem estamos desenhando

| Necessidade | Exemplos | Resposta principal |
|---|---|---|
| Leitura inicial ou dificuldade de leitura | Crianças de 6 a 8 anos, dislexia | Ícones e fotos grandes, frases curtas, fonte de leitura facilitada, espaçamento maior |
| Atenção | TDAH | Uma atividade em destaque, modo foco, modo simples, tempo visível |
| Sensibilidade sensorial | TEA | Modo baixo estímulo: sem animação, sem som, cores estáveis |
| Baixa visão | Crianças e responsáveis | 4 níveis de fonte, alto contraste, zoom sem perda de conteúdo |
| Coordenação motora | Crianças pequenas, deficiência motora | Alvos grandes, espaçamento entre alvos, sem gestos complexos |
| Cegueira | Responsáveis ou adolescentes | Leitores de tela, ordem de foco lógica, rótulos descritivos |
| Ansiedade com cobrança | Qualquer criança | Linguagem positiva, tempo como apoio e não como prazo, ajuda sem punição |

## 2. Preferências do briefing e como são aplicadas

Cada preferência é guardada por perfil (RF-24), resolvida por `resolveTheme` e aplicada por tokens (ver [08 – Design system](./08-design-system.md)).

| Preferência (briefing) | Opções | Efeito técnico |
|---|---|---|
| Leitura: tamanho da fonte | 4 níveis: 100%, 115%, 130%, 150% | Multiplica a escala do sistema. Web: `font-size` do `html` em porcentagem, demais tamanhos em `rem`. Mobile: multiplicador sobre a escala de fonte do sistema. |
| Cores: contraste | Padrão, alto | Troca o conjunto de tokens de cor; no alto contraste, bordas ficam mais espessas, os tons pastel viram fundo liso e superfícies perdem tons intermediários |
| Cores: tema | Claro, escuro | Troca o conjunto de tokens de cor; valor inicial segue o sistema |
| Fonte | Padrão, leitura facilitada, dislexia | Troca a família; nas duas últimas também aumenta altura de linha e espaçamento entre letras e palavras |
| Complexidade da interface | Padrão, simples | `density = simples`: uma ação principal por tela, navegação reduzida, textos de apoio mais curtos, listas viram passo a passo |
| Modo baixo estímulo: movimento | Ligado, reduzido | `motion.enabled = false`: transições instantâneas, temporizador em passos, sem confete; valor inicial segue o sistema |
| Modo baixo estímulo: sons | Ligados, desligados | `sound.enabled`: sons de retorno e de notificação da criança |

Onde se configura: Área dos pais → Configurações → escolher o perfil (o próprio ou o de cada criança). Uma pré-visualização mostra "Meu dia" com as opções escolhidas antes de salvar.

Combinações são livres. As mais usadas devem ser testadas explicitamente (ver seção 6).

## 3. Requisitos do briefing e como são atendidos

| Requisito | Como |
|---|---|
| Ajustes reais de legibilidade (fonte, contraste, espaçamento) | Tokens semânticos; nenhum componente usa valor fixo; layout flexível que cresce em altura |
| Botões e áreas clicáveis ampliadas | Mínimo de 48 px/dp; 56 na área da criança; pelo menos 8 de distância entre alvos |
| Feedback claro após cada ação | Toda ação produz confirmação visível com ícone e texto, anunciada a leitores de tela; som e vibração opcionais; estado de carregamento em toda ação assíncrona |
| Redução de complexidade visual | Modo simples; uma atividade em destaque em "Meu dia"; no máximo uma ação primária por tela |
| Animações suaves e controláveis | Durações curtas (até 300 ms), sem piscar, sem movimento em paralaxe; tudo desligável |

## 4. Diretrizes por área

### Estrutura e navegação

- Web: HTML semântico (`main`, `nav`, cabeçalhos em ordem, `button` para ações, `a` para navegação), link "pular para o conteúdo", foco movido para o título ao trocar de rota.
- Mobile: papéis, rótulos, dicas e estados de acessibilidade em todo elemento interativo; elementos decorativos ocultos do leitor de tela; cartões agrupados como um único elemento focável.
- Navegação completa por teclado na web, sem armadilhas de foco; diálogos prendem o foco e o devolvem ao fechar.
- Ordem de foco igual à ordem visual.

### Cor e contraste

- Texto: mínimo 4,5:1; texto grande e elementos de interface: mínimo 3:1. O tema de alto contraste mira 7:1.
- Nenhuma informação depende só de cor: estados usam ícone e texto.
- Paleta verificada em [11 – Padrão visual](./11-padrao-visual.md); os oito temas (duas áreas x claro/escuro x contraste padrão/alto) passam por teste automático de contraste.

### Texto e linguagem

- Frases curtas, voz ativa, uma ideia por frase. Verbos no imperativo afetivo ("Escove os dentes"), sem negativas duplas.
- Na área da criança, nenhuma palavra nem cor de falha: "Vamos tentar de novo" em vez de "Reprovada"; "Ainda não feita" em vez de "Atrasada"; o estado `NAO_REALIZADA` usa aparência neutra, nunca vermelho.
- Texto nunca em imagem. Todo ícone de tarefa tem rótulo.
- Alinhamento à esquerda, sem texto justificado, sem blocos em maiúsculas.

### Tempo

- O temporizador é ajuda, não prazo: nada expira (RN-20). Isso atende também ao critério de tempo ajustável das WCAG.
- Relógio visual em forma de disco, com alternativa textual ("faltam 4 minutos") anunciada apenas em marcos, para não sobrecarregar o leitor de tela.

### Movimento, som e háptica

- Respeitar a preferência de movimento reduzido do sistema além da preferência do app.
- Sem conteúdo que pisque. Celebrações são curtas e opcionais.
- Sons curtos e suaves; nunca som de erro na área da criança.

### Formulários (área dos pais)

- Rótulos visíveis sempre; nada de placeholder como rótulo.
- Erros ao lado do campo, em texto, com orientação de correção, e anunciados.
- Tipos de teclado corretos; preenchimento automático habilitado em e-mail e senha.
- Ações destrutivas pedem confirmação e podem ser desfeitas quando possível.

### Gestos e alvos

- Toda ação por gesto (arrastar para reordenar em "Eu escolho") tem alternativa por botões ("subir", "descer").
- Sem ações que dependam de toque longo, duplo toque ou precisão.

## 5. Modo simples em cada tela

| Tela | Padrão | Simples |
|---|---|---|
| Meu dia | Linha do tempo com os três períodos e destaque na atividade atual | Somente a atividade atual, em tela cheia, com "o que vem depois" em um toque |
| Tarefa guiada | Lista de etapas com a atual destacada | Uma etapa por tela |
| Eu escolho | Três cartões lado a lado | Um cartão por vez com "próxima opção" |
| Loja | Grade de experiências | Lista de um item por linha, com botão único |
| Painel da semana | Todas as crianças e dias em grade | Uma criança por vez, resumo em três números |
| Fila de confirmação | Lista com seleção em lote | Um item por vez: aprovar ou devolver |
| CRUD de tarefa | Formulário em seções | Assistente em passos, um grupo de campos por tela |

## 6. Verificação

### Automática (no CI)

| Ferramenta | Alvo |
|---|---|
| Regras de lint de acessibilidade para JSX (web) e para React Native | Todo o código de apresentação |
| axe nos testes de componente e nos testes ponta a ponta com Playwright | Telas web em tema claro, escuro e alto contraste |
| Teste de contraste dos tokens (script em `packages/tokens`) | Todos os pares texto/fundo de todos os temas |
| Lighthouse (acessibilidade) | Páginas principais da web |

Testes automáticos detectam apenas parte dos problemas; por isso há também o roteiro manual.

### Manual (antes de cada marco)

| Roteiro | Como |
|---|---|
| Teclado | Percorrer cadastro, criação de tarefa, aprovação e tarefa guiada sem mouse |
| Leitor de tela web | NVDA com Firefox ou Chrome; VoiceOver com Safari |
| Leitor de tela mobile | TalkBack (Android) e VoiceOver (iOS) nos fluxos da criança e na fila de confirmação |
| Zoom e fonte | Web a 200% e 400% de zoom; mobile com fonte do sistema no máximo e nível 4 do app |
| Combinações | Alto contraste + escuro + nível 4; dislexia + simples + baixo estímulo; padrão |
| Movimento | Sistema com movimento reduzido ativo: nenhuma animação deve ocorrer |
| Cor | Simulação de daltonismo no navegador; estados ainda distinguíveis |

### Com pessoas

Se possível, uma sessão curta com 2 ou 3 crianças de idades diferentes e um responsável, observando a execução de "Meu dia" e de uma tarefa guiada. Os achados entram no backlog como histórias da trilha de qualidade.

## 7. Definição de pronto para acessibilidade

Uma história com interface só é concluída quando:

- [ ] Usa apenas componentes do design system e tokens semânticos.
- [ ] Funciona por teclado (web) e por leitor de tela (web e mobile).
- [ ] Foi vista em tema escuro, alto contraste e nível 4 de fonte.
- [ ] Funciona no modo simples e com movimento reduzido.
- [ ] Toda ação tem feedback visível e anunciado.
- [ ] Passa nas verificações automáticas do CI.
