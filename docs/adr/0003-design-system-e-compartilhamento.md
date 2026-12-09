# ADR 0003 – Design system e compartilhamento entre web e mobile

- **Status**: aceito
- **Relacionados**: [08 – Design system](../08-design-system.md), [09 – Acessibilidade](../09-acessibilidade.md), [11 – Padrão visual](../11-padrao-visual.md)

## Contexto

O briefing exige coerência visual e cognitiva entre web e mobile e ajustes reais de acessibilidade (fonte, contraste, espaçamento, movimento). O time quer centralizar o design system em uma biblioteca e saber se é possível compartilhar componentes.

A dificuldade técnica: React na web renderiza elementos HTML com CSS; React Native renderiza `View`, `Text` e `Pressable` com estilos em JavaScript. Um componente escrito para um não roda no outro sem uma camada de tradução.

## Alternativas

| Alternativa | Como funciona | Prós | Contras |
|---|---|---|---|
| A. Componentes universais com `react-native-web` | Escreve-se em primitivas do React Native; na web elas viram HTML | Um único código de componente | HTML gerado é genérico (muitos `div`), o que dificulta semântica, formulários nativos, foco por teclado e ARIA fino; integração com Server Components do Next.js é limitada; bugs de uma plataforma afetam a outra |
| B. Biblioteca universal pronta (Tamagui, NativeWind/gluestack) | Camada que compila estilos para as duas plataformas | Menos código próprio; tokens e temas embutidos | Curva de aprendizado e configuração de build em monorepo; dependência forte de terceiros; menos controle sobre acessibilidade de cada plataforma |
| C. Tokens compartilhados + duas implementações com contrato comum | Um pacote de tokens e temas; `ui-web` em HTML/CSS e `ui-native` em React Native, com os mesmos nomes de componentes e as mesmas props | Semântica e acessibilidade nativas de cada plataforma; sem camada de tradução; risco técnico baixo | Cada componente é implementado duas vezes; exige disciplina para manter os contratos alinhados |

## Decisão

Adotar a **alternativa C**: não compartilhar a implementação visual dos componentes; compartilhar tudo o que está abaixo e acima dela.

A acessibilidade é o principal critério de avaliação do projeto. HTML semântico na web e APIs de acessibilidade nativas no mobile dão o melhor resultado com o menor risco. O custo de duplicar componentes é limitado: o catálogo previsto tem cerca de 25 componentes e o time tem uma trilha dedicada ao design system.

## O que é compartilhado

| Item | Compartilhado? | Pacote |
|---|---|---|
| Tokens (cor, tipografia, espaçamento, raio, tamanhos de toque, duração de animação) | Sim | `packages/tokens` |
| Temas (claro, escuro, alto contraste) e resolução das preferências de acessibilidade | Sim | `packages/tokens` |
| Contratos de componentes (tipos de props, variantes, tamanhos) | Sim | `packages/ui-contracts` |
| Conjunto de ícones (nomes e SVGs de origem) | Sim | `packages/icons` |
| Textos e traduções | Sim | `packages/i18n` |
| Entidades, casos de uso, validações | Sim | `packages/domain`, `packages/application` |
| Implementação visual dos componentes | Não | `packages/ui-web`, `packages/ui-native` |
| Navegação e layout de tela | Não | `apps/web`, `apps/mobile` |

## Como manter a coerência sem compartilhar implementação

- `ui-contracts` define, por exemplo, `ButtonProps`; `ui-web` e `ui-native` são obrigados a implementá-lo. Divergência vira erro de compilação.
- Os tokens são gerados a partir de uma única fonte para variáveis CSS (web) e objeto TypeScript (mobile).
- Storybook para `ui-web` e para `ui-native`, com as mesmas histórias por componente, usado na revisão visual.
- Um componente só entra no catálogo quando existe nas duas plataformas.

## Consequências

- O design system é publicado como pacotes internos do monorepo (ver [ADR 0006](./0006-monorepo-vs-multirepo.md)). Publicar em registro npm é possível depois, sem mudar a estrutura.
- Histórias de componentes no backlog aparecem em pares (web e native) e podem ser feitas por pessoas diferentes, em paralelo.

## Critérios de revisão

Rever a alternativa B se o catálogo ultrapassar muito o previsto e a manutenção duplicada passar a atrasar entregas.
