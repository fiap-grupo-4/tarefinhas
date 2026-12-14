import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createControlStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    control: {
      minHeight: theme.space.touchMin,
      justifyContent: 'center',
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.card,
    },
    invalid: {
      borderColor: theme.colors.feedback.danger,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
