import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createStepperStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
    },
    button: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.page,
    },
    value: {
      minWidth: theme.space[6],
      color: theme.colors.text.default,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.55,
    },
  });
}
