import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createIconButtonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      minHeight: theme.space.touchMin,
      borderWidth: theme.shape.borderWidth,
      borderRadius: theme.shape.radius.field,
    },
    primary: {
      backgroundColor: theme.colors.action.primary,
      borderColor: 'transparent',
    },
    secondary: {
      backgroundColor: theme.colors.surface.card,
      borderColor: theme.colors.border.default,
    },
    quiet: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
    danger: {
      backgroundColor: theme.colors.feedback.danger,
      borderColor: 'transparent',
    },
    large: {
      width: theme.space.touchChildMin,
      minHeight: theme.space.touchChildMin,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
