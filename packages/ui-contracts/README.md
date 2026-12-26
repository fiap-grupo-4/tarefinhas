# @app/ui-contracts

Contratos TypeScript (tipos de props) dos componentes do design system, compartilhados entre `ui-web` e `ui-native`. **Somente tipos** — nenhuma implementação — para que as duas bibliotecas de componentes exponham APIs idênticas.

## Arquitetura

Arquivos por categoria de componente, espelhando a organização de `ui-web/src` e `ui-native/src`:

| Arquivo         | Contratos                                                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `common.ts`     | `BaseProps`, `AccessibilityProps`, `FieldProps`, `SpaceToken`, `FeedbackTone`...                                                                                                       |
| `actions.ts`    | `ButtonProps`, `IconButtonProps`, `HelpButtonProps`, `ListenButtonProps`                                                                                                               |
| `base.ts`       | `TextProps`, `HeadingProps`, `AvatarProps`, `DividerProps`, `StackProps`, `SurfaceProps`                                                                                               |
| `forms.ts`      | `TextFieldProps`, `SelectProps`, `SwitchProps`, `StepperProps`, `TimeFieldProps`...                                                                                                    |
| `feedback.ts`   | `BannerProps`, `DialogProps`, `ToastProps`, `SkeletonProps`, `ProgressBarProps`, `ErrorStateProps`...                                                                                  |
| `navigation.ts` | `TopBarProps`, `TabBarProps`, `ListItemProps`, `SideNavProps`, `WizardStepsProps`                                                                                                      |
| `domain.ts`     | `TaskCardProps`, `StatusPillProps`, `StepListProps`, `RewardCardProps`, `SkillMeterProps`, `TimelinePeriodProps`, `VisualTimerProps`, `StatProps`, `MascotProps`, `LevelBadgeProps`... |

### Modelo

- Cada componente em `ui-web`/`ui-native` implementa `XxxProps` daqui; divergência de API entre plataformas vira erro de tipo.
- Os tipos de domínio são **view models neutros** (`OccurrenceStatusView`, `PeriodView`, `StepListStep`) — strings/dados, não entidades de `@app/domain`, pois os pacotes de UI não dependem do domínio.
- Acessibilidade é contrato: `AccessibilityProps`/`AccessibleName` forçam labels nas implementações.

## Uso

```ts
import type { ButtonProps, TaskCardProps } from '@app/ui-contracts';
```

## Comandos

```sh
pnpm --filter @app/ui-contracts typecheck
pnpm --filter @app/ui-contracts lint
```
