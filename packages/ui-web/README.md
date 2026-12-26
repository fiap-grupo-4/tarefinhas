# @app/ui-web

Biblioteca de componentes React (web) do design system Tarefinhas. Implementa os contratos de `@app/ui-contracts` com os tokens de `@app/tokens`, usada por `apps/web` e documentada/testada via Storybook.

## Arquitetura

Componentes organizados por categoria; cada um fica em sua própria pasta com implementação, teste e stories:

```
src/
  actions/      button, icon-button, help-button, listen-button
  base/         avatar, divider, heading, icon, stack, surface, text
  forms/        text-field, select, checkbox, switch, stepper,
                segmented-control, icon-picker, field-shell
  feedback/     banner, dialog, empty-state, error-state, progress-bar,
                skeleton, toast
  navigation/   top-bar, tab-bar, list-item, side-nav, wizard-steps
  domain/       task-card, status-pill, step-list, reward-card, points-badge,
                skill-meter, school-event-card, choice-card, timeline-period,
                visual-timer, stat, mascot, level-badge
  theme/        ThemeProvider — injeta o ResolvedTheme via CSS vars
  theme-preview/ painel de preview de tema para o Storybook
  test/         setup do Vitest + Testing Library (jsdom)
  index.ts
```

### Convenções

- Cada componente implementa `XxxProps` de `@app/ui-contracts` — API idêntica à do `ui-native`.
- Estilos usam **apenas tokens semânticos** (CSS custom properties e SCSS modules); valores literais de cor/espaçamento são proibidos.
- O pacote **não depende de `@app/domain`** — recebe view models neutros (`OccurrenceStatusView`, `PeriodView`).
- Acessibilidade via `eslint-plugin-jsx-a11y` e `AccessibilityProps` do contrato.

## Uso

```tsx
import { ThemeProvider, Button, TaskCard } from '@app/ui-web';

<ThemeProvider theme={resolvedTheme}>
  <TaskCard title="Arrumar o quarto" status="PENDING" period="MORNING" />
</ThemeProvider>;
```

## Storybook

```sh
pnpm --filter @app/ui-web dev     # http://localhost:6006
pnpm --filter @app/ui-web build   # storybook-static/
```

Todo componente tem stories com `autodocs`.

## Testes

```sh
pnpm --filter @app/ui-web test   # Vitest + Testing Library, ~120 testes
```
