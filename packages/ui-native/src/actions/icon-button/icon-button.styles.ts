import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createIconButtonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderWidth: theme.shape.borderWidth,
      borderRadius: theme.shape.radius.pill,
    },
    primary: {
      backgroundColor: theme.colors.action.primary,
      borderColor: theme.colors.action.primary,
    },
    secondary: {
      backgroundColor: theme.colors.action.round,
      borderColor: theme.colors.action.roundBorder,
    },
    quiet: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
    danger: {
      backgroundColor: theme.colors.surface.page,
      borderColor: theme.colors.feedback.danger,
    },
    large: {
      width: theme.space.touchMin + theme.space[2],
      height: theme.space.touchMin + theme.space[2],
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.55,
      borderStyle: 'dashed',
    },
  });
}
