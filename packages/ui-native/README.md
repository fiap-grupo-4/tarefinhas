# @app/ui-native

Biblioteca de componentes React Native do design system Tarefinhas, espelho da `ui-web` para `apps/mobile` (Expo). Implementa os mesmos contratos de `@app/ui-contracts` com os tokens de `@app/tokens`.

## Arquitetura

Mesma organização por categoria da `ui-web` — cada componente em sua pasta com implementação e teste (Jest + React Native Testing Library):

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
  theme/        UiThemeProvider + TextStyle — resolve tokens em styles nativos
  theme-preview/ preview de tema para o Storybook native
  index.ts
```

### Convenções

- Props vêm de `@app/ui-contracts`, mantendo paridade de API com a web.
- Estilos derivam exclusivamente de tokens semânticos resolvidos pelo `UiThemeProvider` (nada de valores literais).
- Sem dependência de `@app/domain` — componentes recebem view models neutros.
- Ícones via `@app/icons/native` (`lucide-react-native`).

## Uso

```tsx
import { UiThemeProvider, Button, TaskCard } from '@app/ui-native';

<UiThemeProvider theme={resolvedTheme}>
  <TaskCard title="Arrumar o quarto" status="PENDING" period="MORNING" />
</UiThemeProvider>;
```

## Storybook native

O catálogo fica em `apps/mobile/.rnstorybook` e abre na rota `/storybook` do app (só em `__DEV__`, via `EXPO_PUBLIC_STORYBOOK_ENABLED=true`).

```sh
pnpm --filter @app/mobile run storybook:start
```

## Testes

```sh
pnpm --filter @app/ui-native test   # Jest/jest-expo, ~89 testes
```
