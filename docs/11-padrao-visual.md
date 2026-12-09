# 11 – Padrão visual e ferramentas de prototipação

Este documento propõe o padrão visual inicial. Os valores abaixo são a fonte para `packages/tokens` (ver [08 – Design system](./08-design-system.md)) e devem ser refinados na prototipação.

## Princípios

1. **Calmo e claro**: poucas cores por tela, muito espaço, uma ação principal.
2. **Grande e tocável**: ícones, fotos e botões grandes, principalmente na área da criança.
3. **Positivo**: nenhuma cor ou ícone de punição na área da criança. Vermelho só aparece em ações destrutivas da área dos pais.
4. **Igual nos dois lugares**: web e mobile usam os mesmos tokens, ícones, nomes e ordem.
5. **Ajustável**: tudo responde às preferências de acessibilidade.

## Cores

Razões de contraste calculadas pela fórmula de luminância relativa das WCAG 2.x. Mínimo exigido: 4,5:1 para texto e 3:1 para elementos de interface.

### Tema claro (contraste padrão)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `surface.page` | `#FFFFFF` | Fundo | |
| `surface.card` | `#F6F7FB` | Cartões | |
| `text.default` | `#1B1F3B` | Texto | 16,08 sobre página; 15,02 sobre cartão |
| `text.muted` | `#4A5072` | Texto de apoio | 7,83 sobre página; 7,31 sobre cartão |
| `action.primary` | `#4338CA` | Botões e links | 7,90 sobre página; texto branco sobre ele: 7,90 |
| `feedback.success` | `#17703F` | Concluído, aprovado | 6,13 |
| `feedback.attention` | `#8A5A00` | Aguardando, tentar de novo | 5,93 |
| `feedback.info` | `#0B63B6` | Escola, informações | 6,04 |
| `feedback.danger` | `#B3261E` | Excluir (só área dos pais) | 6,54 |
| `accent.points` | `#B4470C` | Pontos | 5,46 |
| `border.default` | `#767B9B` | Bordas de campos | 4,14 |
| `period.morning` | `#FFF4D6` | Fundo da manhã | texto padrão: 14,68 |
| `period.afternoon` | `#DDF1FF` | Fundo da tarde | texto padrão: 13,86 |
| `period.night` | `#E6E3FA` | Fundo da noite | texto padrão: 12,81 |

### Tema escuro (contraste padrão)

| Token | Valor | Contraste sobre `surface.page` |
|---|---|---|
| `surface.page` | `#12142A` | |
| `surface.card` | `#1C1F3D` | |
| `text.default` | `#F2F3FA` | 16,37 (14,46 sobre cartão) |
| `text.muted` | `#B9BEDD` | 9,90 (8,74 sobre cartão) |
| `action.primary` | `#A5B4FC` | 9,09; texto `#12142A` sobre ele: 9,09 |
| `feedback.success` | `#6EE7A8` | 11,78 |
| `feedback.attention` | `#FCD34D` | 12,56 |
| `feedback.info` | `#7CC4FF` | 9,66 |
| `feedback.danger` | `#FFB4AB` | 10,67 |
| `accent.points` | `#FDBA74` | 10,74 |
| `border.default` | `#8A90B8` | 5,83 |
| `period.morning` | `#3D3210` | texto padrão sobre ele: 11,42 |
| `period.afternoon` | `#10324A` | texto padrão sobre ele: 12,03 |
| `period.night` | `#2A2550` | texto padrão sobre ele: 12,83 |

### Alto contraste

| Token | Claro | Contraste | Escuro | Contraste |
|---|---|---|---|---|
| `surface.page` | `#FFFFFF` | | `#000000` | |
| `text.default` | `#000000` | 21,00 | `#FFFFFF` | 21,00 |
| `action.primary` | `#1E1B8F` | 13,05 | `#C7D2FE` | 14,08 |
| `feedback.success` | `#0B4A27` | 10,38 | `#86EFAC` | 14,96 |
| `feedback.attention` | `#5C3B00` | 10,09 | `#FDE68A` | 16,86 |
| `feedback.info` | `#063F78` | 10,55 | `#A5D8FF` | 13,87 |
| `feedback.danger` | `#7A0F0A` | 11,05 | `#FFDAD6` | 16,25 |

No alto contraste: cartões usam o fundo da página com borda de 2 px na cor do texto; fundos de período viram faixas com borda e rótulo; não há sombras.

Todos os pares atendem AA; no alto contraste todos passam de 7:1. O script de verificação de contraste deve fazer parte dos testes de `packages/tokens`, para que qualquer alteração de cor seja conferida automaticamente.

### Uso de cor

- Estados sempre com cor + ícone + texto.
- Cada período do dia tem cor de fundo e ícone próprios (sol nascendo, sol, lua).
- Eventos escolares usam `feedback.info` e ícone de escola, para se distinguirem das tarefas.

## Tipografia

| Opção (preferência "Fonte") | Família sugerida | Licença | Ajustes |
|---|---|---|---|
| Padrão | Nunito Sans | Aberta (OFL) | Altura de linha 1,5 |
| Leitura facilitada | Atkinson Hyperlegible | Aberta (OFL) | Altura de linha 1,6; espaçamento entre letras +2% |
| Dislexia | OpenDyslexic | Aberta (OFL) | Altura de linha 1,7; espaçamento entre letras +5%; entre palavras +15% |

As pesquisas sobre fontes específicas para dislexia não são conclusivas; por isso a opção também aumenta os espaçamentos, que têm efeito mais consistente na leitura. As licenças devem ser conferidas na fonte oficial antes de empacotar os arquivos.

### Escala (nível 1 = 100%)

| Token | Tamanho | Peso | Uso |
|---|---|---|---|
| `display` | 32 | 800 | Atividade em destaque |
| `title` | 24 | 700 | Título de tela |
| `subtitle` | 20 | 700 | Seções, cartões |
| `body` | 16 | 400 | Texto |
| `body.child` | 18 | 400 | Texto na área da criança |
| `label` | 16 | 600 | Botões e rótulos |
| `caption` | 14 | 400 | Apoio (tamanho mínimo) |

Níveis de fonte: 1 = 100%, 2 = 115%, 3 = 130%, 4 = 150%, sempre multiplicando a escala do sistema.

## Espaço, forma e tamanhos

| Token | Valor |
|---|---|
| Escala de espaço | 4, 8, 12, 16, 24, 32, 48, 64 |
| `touch.min` | 48 (área dos pais), 56 (área da criança) |
| Distância mínima entre alvos | 8 |
| Raio | 8 (campos), 16 (cartões), 999 (pílulas e botões da criança) |
| Borda | 1 (padrão), 2 (alto contraste) |
| Indicador de foco | 3, cor `action.primary`, afastado 2 do elemento |
| Largura máxima de texto | cerca de 65 caracteres por linha |
| Pontos de quebra (web) | 480, 768, 1024, 1280 |

## Ícones e imagens

- Um único conjunto de ícones de traço arredondado com licença aberta (sugestões: Phosphor ou Lucide), embalado em `packages/icons`. Conferir a licença na adoção.
- Tamanhos: 24 (interface), 32 (listas), 64 a 96 (ícone de tarefa em destaque).
- Ícones de tarefa: biblioteca fechada de cerca de 60 ícones por categoria (higiene, estudo, casa, alimentação, lazer, escola). A família também pode usar foto própria.
- Fotos em cartões grandes, cantos arredondados, sempre com texto ao lado.
- Avatares: conjunto de ilustrações neutras, sem exigir foto da criança.

## Movimento

| Token | Valor | Uso |
|---|---|---|
| `duration.short` | 150 ms | Pressionar, alternar |
| `duration.medium` | 250 ms | Entrada de cartões, troca de etapa |
| `duration.celebrate` | até 1200 ms | Conclusão de tarefa (opcional) |
| Curva | ease-out | Todas |

- Apenas opacidade e pequenos deslocamentos (até 16 px). Sem paralaxe, sem rotação contínua, sem piscar.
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
| Ilustração | Presente (avatar, ícones grandes, períodos coloridos) | Discreta |
| Tom | Lúdico e encorajador | Direto e informativo |
| Paleta | Mesma | Mesma |

A paleta e os componentes são os mesmos; mudam tamanho, densidade e tom. Para adolescentes, o modo padrão da área da criança com tema escuro oferece uma aparência menos infantil sem criar um terceiro tema.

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
| **Figma** (recomendada) | Protótipos de web e mobile, biblioteca de componentes, variáveis para tokens e modos (claro, escuro, alto contraste) | Verificar os limites do plano gratuito ou o plano educacional para o time |
| Penpot | Alternativa de código aberto ao Figma, com suporte a tokens de design | Boa opção se o plano do Figma limitar o time |
| Tokens Studio (plugin) ou exportação JSON própria | Sincronizar `packages/tokens` com o Figma | Evita divergência entre protótipo e código |
| Storybook | Protótipo vivo dos componentes em código, com alternância de preferências | Serve de documentação do design system |
| Stark ou verificador de contraste do navegador | Checagem de contraste e simulação de daltonismo no protótipo | Complementa o teste automático de tokens |
| Excalidraw ou FigJam | Wireframes rápidos e fluxos | Para a primeira rodada de ideias |
| Expo Go / development build e deploy de preview da web | Validar o protótipo em aparelhos reais | Indispensável para testar tamanho de toque e leitor de tela |

Sequência sugerida:

1. Wireframes de baixa fidelidade de "Meu dia", tarefa guiada, fila de confirmação e painel.
2. Variáveis no Figma a partir dos tokens deste documento.
3. Componentes base no Figma e, em paralelo, no Storybook.
4. Protótipo navegável dos fluxos principais em modo padrão e modo simples.
5. Revisão de acessibilidade do protótipo antes de implementar as telas.
