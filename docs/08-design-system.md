# 08 – Design system

Decisão de base: [ADR 0003](./adr/0003-design-system-e-compartilhamento.md). Resumo: tokens, temas, contratos, ícones e textos são compartilhados; a implementação visual dos componentes é separada por plataforma. Os valores visuais estão em [11 – Padrão visual](./11-padrao-visual.md).

## Pacotes

```mermaid
flowchart TB
  Tokens["packages/tokens<br/>tokens, temas, resolução de preferências"]
  Contracts["packages/ui-contracts<br/>tipos de props"]
  Icons["packages/icons<br/>SVGs e nomes"]
  I18n["packages/i18n<br/>textos"]
  UIWeb["packages/ui-web<br/>HTML + CSS"]
  UINative["packages/ui-native<br/>React Native"]
  Web["apps/web"]
  Mobile["apps/mobile"]

  Tokens --> UIWeb
  Tokens --> UINative
  Contracts --> UIWeb
  Contracts --> UINative
  Icons --> UIWeb
  Icons --> UINative
  UIWeb --> Web
  UINative --> Mobile
  I18n --> Web
  I18n --> Mobile
```

| Pacote | Conteúdo | Saídas |
|---|---|---|
| `tokens` | Tokens primitivos e semânticos, temas por área, função `resolveTheme(preferencias, sistema, area)` | Variáveis CSS (web), objeto TypeScript (mobile), JSON para o Figma |
| `ui-contracts` | Interfaces de props, variantes e tamanhos | Tipos TypeScript |
| `icons` | Ícones de interface e ícones de tarefas | Componentes SVG para web e para `react-native-svg` |
| `i18n` | Textos por chave, incluindo rótulos de acessibilidade | JSON por idioma |
| `ui-web` | Componentes em HTML semântico com CSS Modules | Componentes React |
| `ui-native` | Componentes em primitivas do React Native | Componentes React Native |

## Tokens

### Três níveis

| Nível | Exemplo | Quem usa |
|---|---|---|
| Primitivo | `color.indigo.700`, `space.4`, `font.size.300` | Apenas temas |
| Semântico | `color.action.primary`, `color.text.default`, `space.touch.min`, `motion.duration.short` | Componentes |
| De componente (quando necessário) | `button.height.child` | Um componente |

Componentes nunca usam tokens primitivos nem valores fixos. Isso é o que torna reais os ajustes de acessibilidade: mudar a preferência troca o valor do token semântico e todos os componentes acompanham.

### Categorias

| Categoria | Tokens |
|---|---|
| Cor | `text`, `surface`, `action`, `border`, `feedback` (sucesso, atenção, informação, perigo, aviso neutro), `period` (manhã, tarde, noite), `pastel` (camada da área da criança), `focus`, `overlay` |
| Tipografia | família, tamanho, altura de linha, espaçamento entre letras e palavras, peso |
| Espaço | escala de 4 px; `touch.min` |
| Forma | raios, espessura de borda, espessura do indicador de foco |
| Movimento | durações, curvas, `motion.enabled` |
| Som e háptica | `sound.enabled`, tipos de retorno (sucesso, toque, aviso suave) |
| Densidade | `density` (padrão, simples) |

### Resolução do tema

```mermaid
flowchart LR
  Pref["Preferências do perfil<br/>fonte, contraste, tema, família de fonte,<br/>complexidade, baixo estímulo"]
  Sis["Preferências do sistema<br/>escala de fonte, esquema de cores,<br/>movimento reduzido"]
  Area["Área<br/>guardian ou child"]
  Res["resolveTheme()"]
  Tema["Tema resolvido<br/>conjunto de tokens semânticos"]
  CSS["Web: atributos data-* no html<br/>+ variáveis CSS escopadas por data-area"]
  RN["Mobile: objeto de tema<br/>no ThemeProvider"]

  Pref --> Res
  Sis --> Res
  Area --> Res
  Res --> Tema
  Tema --> CSS
  Tema --> RN
```

`resolveTheme` é uma função pura, testada em `packages/tokens`, e é a mesma nas duas plataformas. A área (`guardian` ou `child`) é o terceiro argumento e define o conjunto de cores, a forma, o tamanho mínimo de toque e o peso das ações; na web ela vira o atributo `data-area`, aplicado no grupo de rotas `(child)` e `(family)`. Combinações suportadas: 2 áreas x 2 temas x 2 contrastes x 3 famílias de fonte x 4 níveis de fonte x 2 densidades x movimento ligado ou desligado.

## Contratos de componentes

Exemplo de contrato (ilustrativo):

```ts
// packages/ui-contracts/src/button.ts
export type ButtonVariant = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'default' | 'large';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconName?: IconName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}
```

Convenções:

- As props têm o mesmo nome nas duas plataformas (`onPress`, não `onClick`), para que view models e exemplos sejam intercambiáveis.
- Todo componente interativo exige um rótulo acessível pelo contrato (`label` ou `accessibilityLabel` obrigatório).
- Variantes e tamanhos são uniões fechadas; não se passam estilos arbitrários.

## Catálogo previsto

| Grupo | Componentes |
|---|---|
| Base | `Text`, `Heading`, `Icon`, `Avatar`, `Surface`, `Stack`, `Divider` |
| Ações | `Button`, `IconButton`, `HelpButton`, `ListenButton` |
| Formulários | `TextField`, `Select`, `Checkbox`, `Switch`, `SegmentedControl`, `Stepper`, `TimeField`, `IconPicker` |
| Feedback | `Toast`, `Banner`, `ProgressBar`, `Skeleton`, `EmptyState`, `ErrorState`, `Dialog` |
| Navegação | `TabBar`, `TopBar`, `ListItem`, `SideNav`, `WizardSteps` |
| Domínio | `TaskCard`, `TimelinePeriod`, `StepList`, `VisualTimer`, `PointsBadge`, `SkillMeter`, `RewardCard`, `ChoiceCard`, `SchoolEventCard`, `StatusPill`, `Stat`, `Mascot`, `LevelBadge` |

Componentes de domínio recebem dados prontos por props e não conhecem casos de uso.

## Regras de acessibilidade embutidas nos componentes

| Regra | Implementação |
|---|---|
| Área de toque mínima | Todos os interativos aplicam `space.touch.min` (48 na área dos pais; 56 na área da criança), resolvido pela área do tema |
| Foco visível | Indicador de foco com token `focus`, espessura mínima de 3 px, em todos os interativos |
| Estado não depende só de cor | `StatusPill`, `Banner` e `Toast` sempre combinam cor, ícone e texto |
| Movimento controlável | Animações leem `motion.enabled` e `motion.duration`; com movimento desligado, a troca é instantânea ou em passos |
| Feedback após ação | `Toast` e `Banner` anunciam para leitores de tela (região viva na web; anúncio de acessibilidade no mobile) |
| Texto escalável | Tamanhos em `rem` na web e com ajuste de fonte do sistema ativo no mobile; contêineres crescem em altura |

## Fluxo de trabalho

1. O token ou componente é desenhado no Figma usando as variáveis exportadas de `packages/tokens`.
2. O contrato é escrito em `ui-contracts`.
3. As implementações web e native são feitas em paralelo, cada uma com sua história no Storybook.
4. A revisão compara as duas histórias lado a lado nos temas claro, escuro e alto contraste, e no maior nível de fonte.
5. O componente só é liberado para as aplicações quando existe nas duas plataformas.

## Documentação e testes

| Item | Web | Mobile |
|---|---|---|
| Catálogo | Storybook | Storybook para React Native |
| Testes de componente | Testing Library + axe | React Native Testing Library |
| Barra de preferências no catálogo | Alterna tema, contraste, fonte, nível e movimento | Idem |

## Versionamento

Pacotes internos do monorepo, sem publicação em registro nesta fase. Mudanças que quebram contrato são feitas em um único pull request com os ajustes nas duas aplicações. Se o design system for reutilizado por outros produtos, os pacotes `tokens`, `ui-contracts`, `icons`, `ui-web` e `ui-native` podem ser publicados sem mudança de estrutura.
