# 11 – Padrão visual e ferramentas de prototipação

Este documento descreve o padrão visual atual, implementado em `packages/tokens` (ver [08 – Design system](./08-design-system.md)). O sistema tem duas **áreas tematizáveis**: `guardian` (responsáveis) e `child` (crianças), cada uma com seus temas claro, escuro e alto contraste.

## Princípios

1. **Calmo e claro**: poucas cores por tela, muito espaço, uma ação principal.
2. **Duas vozes visuais**: a área dos responsáveis é sóbria e densa; a área da criança é arredondada, generosa e ilustrada, com uma camada de cores pastel.
3. **Positivo**: nenhuma cor ou ícone de punição na área da criança; estados sem sucesso usam aparência neutra e texto encorajador. Vermelho só aparece em ações destrutivas da área dos pais.
4. **Igual nos dois lugares**: web e mobile usam os mesmos tokens, ícones, nomes e ordem.
5. **Ajustável**: tudo responde às preferências de acessibilidade.

## Áreas e temas

`resolveTheme(preferences, system, area)` recebe a área (`'guardian'` ou `'child'`) e emite `data-area` para o DOM. Na web, as variáveis `--guardian-color-*` e `--child-color-*` são preenchidas pelos blocos de tema e mapeadas para os nomes genéricos dentro de cada escopo `[data-area]`; no mobile, o objeto de tema resolvido já traz os valores da área.

Combinações cobertas: 2 áreas × 2 temas × 2 contrastes = 8 conjuntos de cor, multiplicados pelas 3 famílias de fonte, 4 níveis de fonte, 2 densidades e movimento ligado ou reduzido.

## Cores

Razões de contraste calculadas pela fórmula de luminância relativa das WCAG 2.x. Mínimo exigido: 4,5:1 para texto e 3:1 para elementos de interface. Todos os pares dos 8 temas são verificados automaticamente nos testes de `packages/tokens`.

### Área dos responsáveis (guardian)

| Token | Claro | Escuro |
|---|---|---|
| `surface.page` | `#EEF3F8` | `#12142A` |
| `surface.card` | `#FFFFFF` | `#1C1F3D` |
| `text.default` | `#1B1F3B` | `#F2F3FA` |
| `text.muted` | `#4A5072` | `#B9BEDD` |
| `action.primary` | `#4338CA` | `#A5B4FC` |
| `feedback.success` | `#17703F` | `#6EE7A8` |
| `feedback.attention` | `#8A5A00` | `#FCD34D` |
| `feedback.info` | `#0B63B6` | `#7CC4FF` |
| `feedback.danger` | `#B3261E` | `#FFB4AB` |
| `accent.points` | `#B4470C` | `#FDBA74` |
| `border.default` | `#767B9B` | `#8A90B8` |
| `border.subtle` | `#E1E4EF` | `#2E3260` |

### Área da criança (child)

| Token | Claro | Escuro |
|---|---|---|
| `surface.page` | `#F7F4FB` | `#15132B` |
| `surface.card` | `#FFFFFF` | `#1E1B3A` |
| `action.primary` | `#1B1F3B` (pílula escura, texto branco) | `#F2F3FA` (pílula clara, texto `#15132B`) |
| `focus.outline` | `#5A4FCF` | `#C8BEFF` |
| `accent.points` | `#A3400B` | `#FDBA74` |
| `action.help` | `#FFD9C7` com borda `#B4470C` | `#FFD9C7` com borda `#FDBA74` |
| `action.onHelp` | `#1B1F3B` | `#1B1F3B` |

O botão "Preciso de ajuda" é sempre pêssego com tinta escura, nos dois temas.

### Camada pastel (só na área da criança)

Fundo de cartões de período, categorias e destaques:

| Tom | Claro | Escuro |
|---|---|---|
| `lavender` | `#E9E5FF` | `#2A2550` |
| `mint` | `#DCF5E8` | `#123528` |
| `peach` | `#FFE6D9` | `#40271C` |
| `sky` | `#DDF1FF` | `#10324A` |
| `vanilla` | `#FFF4D6` | `#3D3210` |
| `rose` | `#FDE4EE` | `#3F1F33` |

Em alto contraste todos os tons pastel viram a cor da página.

### Alto contraste

| Token | Claro | Escuro |
|---|---|---|
| `surface.page` / `surface.card` | `#FFFFFF` | `#000000` |
| `text.default` | `#000000` | `#FFFFFF` |
| `action.primary` | `#1E1B8F` | `#C7D2FE` |
| `feedback.success` | `#0B4A27` | `#86EFAC` |
| `feedback.attention` | `#5C3B00` | `#FDE68A` |
| `feedback.info` | `#063F78` | `#A5D8FF` |
| `feedback.danger` | `#7A0F0A` | `#FFDAD6` |

No alto contraste: cartões usam o fundo da página com borda de 2 px na cor do texto; não há sombras; os tons pastel são substituídos pelo fundo.

### Uso de cor

- Estados sempre com cor + ícone + texto.
- Cada período do dia tem tom pastel e ícone próprios (sol nascendo, sol, lua) na área da criança.
- Eventos escolares usam `feedback.info` e ícone de escola, para se distinguirem das tarefas.

## Tipografia

| Opção (preferência "Fonte") | Família | Licença | Ajustes |
|---|---|---|---|
| Padrão | Nunito Sans; títulos da criança em Nunito (arredondada) | Aberta (OFL) | Altura de linha por variante |
| Leitura facilitada | Atkinson Hyperlegible | Aberta (OFL) | Altura de linha 1,6; espaçamento entre letras +2% |
| Dislexia | OpenDyslexic | Aberta (OFL) | Altura de linha 1,7; espaçamento entre letras +5%; entre palavras +15% |

A Nunito arredondada só aparece nos títulos da área da criança quando a fonte padrão está ativa; nas outras famílias os títulos seguem a fonte escolhida. Pesos disponíveis: 400, 600, 700, 800 e 900.

### Escala (nível 1 = 100%)

| Token | Responsáveis | Criança | Uso |
|---|---|---|---|
| `display` | 32 | 32 | Atividade em destaque |
| `title` | 24 | 24 | Título de tela |
| `subtitle` | 20 | 20 | Seções, cartões |
| `body` | 16 | 18 | Texto |
| `label` | 16 | 18 | Botões e rótulos |
| `caption` | 14 | 14 | Apoio (tamanho mínimo) |

Alturas de linha por variante: `display` 1,2; `title` 1,25; `subtitle` 1,3; `caption` 1,4; demais 1,5. Peso das ações: 700 na área dos pais, 800 na da criança.

Níveis de fonte: 1 = 100%, 2 = 115%, 3 = 130%, 4 = 150%, sempre multiplicando a escala do sistema.

## Espaço, forma e tamanhos

| Token | Responsáveis | Criança |
|---|---|---|
| `touch.min` | 48 | 56 |
| Raio `field` | 8 | 20 |
| Raio `button` | 12 | 999 (pílula) |
| Raio `card` | 16 | 28 |
| Raio `chip` | 999 | 20 |
| Borda | 1 | 2 |
| Sombra de cartão | nenhuma | `0 2px 0 rgba(27,31,59,.06)` |
| Sombra elevada (diálogos) | `shadowLift` | `shadowLift` |

Comum às duas áreas: escala de espaço 4, 8, 12, 16, 24, 32, 48, 64; distância mínima entre alvos 8; indicador de foco com 3 px afastado 2 do elemento; largura máxima de texto cerca de 65 caracteres; scrim de sobreposição `rgba(27,31,59,.55)` no claro e `rgba(0,0,0,.72)` no escuro; pontos de quebra (web) 480, 768, 1024, 1280.

No alto contraste, a borda dos responsáveis passa a 2 px e todas as sombras somem.

## Ícones e imagens

- Conjunto único de ícones de traço arredondado (Lucide, licença ISC), embalado em `packages/icons` com renderizadores para SVG na web e `react-native-svg` no mobile.
- Tamanhos: 18 e 20 (ícones em linha), 24 (interface), 32 (listas), 64 a 96 (ícone de tarefa em destaque).
- Ícones de tarefa: biblioteca fechada por categoria (higiene, estudo, casa, alimentação, lazer, escola). A família também pode usar foto própria.
- Ilustrações do mascote Tico e dos emblemas de nível vivem como dados de forma compartilhados em `packages/icons/src/illustrations.ts`, renderizados por `IllustrationSvg` nas duas plataformas.
- Avatares: conjunto de ilustrações neutras, sem exigir foto da criança.

## Movimento

| Token | Valor | Uso |
|---|---|---|
| `short` | 150 ms | Pressionar, alternar |
| `medium` | 250 ms | Entrada de cartões, troca de etapa |
| `celebrate` | 300 ms | Conclusão de tarefa (opcional) |
| `shimmer` | 2400 ms | Carregamento em esqueleto |
| `spin` | 1000 ms | Indicadores giratórios |
| Curva | ease-out | Todas |

- Apenas opacidade e pequenos deslocamentos (até 16 px). Sem paralaxe, sem rotação contínua em conteúdo, sem piscar.
- Com movimento reduzido: tudo instantâneo; a celebração vira uma ilustração estática com texto.

## Som e háptica

- Três sons curtos: toque, etapa concluída, tarefa concluída. Nenhum som de erro.
- Vibração leve em confirmação de ação, no mobile.
- Tudo desligado quando "sons" estiver desligado.

## Diferença entre as áreas

| Aspecto | Área da criança | Área dos pais |
|---|---|---|
| Densidade | Baixa: um destaque por tela | Média: listas e painéis |
| Tamanho de texto base | 18 | 16 |
| Alvos | 56 | 48 |
| Forma | Bordas 2 px, raios grandes, botões pílula | Bordas 1 px, raios contidos |
| Paleta | Superfícies lilás + camada pastel | Superfícies neutras azul-acinzentadas |
| Primário | Pílula escura | Índigo |
| Ilustração | Presente (Tico, emblemas, períodos em pastel) | Discreta |
| Títulos | Nunito arredondada | Mesma família do corpo |
| Tom | Lúdico e encorajador | Direto e informativo |

Para adolescentes, o modo padrão da área da criança com tema escuro oferece uma aparência menos infantil sem criar um terceiro tema.

## Esboço das telas principais

```
Meu dia (criança)                      Painel da semana (pais)
+----------------------------+         +--------------------------------------+
| Bom dia, Lia!        [120]|         | Semana 8-14 dez        [Lia][Theo]   |
| -- Manhã ----------------- |         +--------------------------------------+
| +------------------------+ |         | Lia      S  T  Q  Q  S  S  D         |
| |      [ícone grande]    | |         | Feitas   4  5  3  .  .  .  .         |
| |   Arrumar a mochila    | |         | Aguard.  1  0  2                     |
| |   3 etapas - 10 min    | |         | Pendent. 0  0  1                     |
| |      [ Começar ]       | |         +--------------------------------------+
| +------------------------+ |         | Aguardando confirmação (3)           |
| Depois: Café da manhã      |         | [Aprovar todas]        [Ver fila]    |
| [Preciso de ajuda]         |         +--------------------------------------+
| -- Tarde: 3 atividades --- |         | Escola: Prova de Matemática - quinta |
+----------------------------+         +--------------------------------------+
```

## Ferramentas de prototipação recomendadas

| Ferramenta | Uso | Observações |
|---|---|---|
| **Figma** (recomendada) | Protótipos de web e mobile, biblioteca de componentes, variáveis para tokens e modos (claro, escuro, alto contraste, por área) | Verificar os limites do plano gratuito ou o plano educacional para o time |
| Penpot | Alternativa de código aberto ao Figma, com suporte a tokens de design | Boa opção se o plano do Figma limitar o time |
| Tokens Studio (plugin) ou exportação JSON própria | Sincronizar `packages/tokens` com o Figma | Evita divergência entre protótipo e código |
| Storybook | Protótipo vivo dos componentes em código, com alternância de área e preferências | Serve de documentação do design system |
| Stark ou verificador de contraste do navegador | Checagem de contraste e simulação de daltonismo no protótipo | Complementa o teste automático de tokens |
| Excalidraw ou FigJam | Wireframes rápidos e fluxos | Para a primeira rodada de ideias |
| Expo Go / development build e deploy de preview da web | Validar o protótipo em aparelhos reais | Indispensável para testar tamanho de toque e leitor de tela |

Sequência sugerida:

1. Wireframes de baixa fidelidade de "Meu dia", tarefa guiada, fila de confirmação e painel.
2. Variáveis no Figma a partir dos tokens deste documento.
3. Componentes base no Figma e, em paralelo, no Storybook.
4. Protótipo navegável dos fluxos principais em modo padrão e modo simples.
5. Revisão de acessibilidade do protótipo antes de implementar as telas.
