import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createButtonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.space[2],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[2],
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
      minHeight: theme.space.touchChildMin,
      paddingHorizontal: theme.space[5],
    },
    child: {
      minHeight: theme.space.touchChildMin,
      paddingHorizontal: theme.space[5],
      borderRadius: theme.shape.radius.card,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
