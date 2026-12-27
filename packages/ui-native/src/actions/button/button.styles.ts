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
      paddingHorizontal: theme.space[4] + theme.space[1],
      paddingVertical: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderRadius: theme.shape.radius.button,
    },
    primary: {
      backgroundColor: theme.colors.action.primary,
      borderColor: theme.colors.action.primary,
    },
    secondary: {
      backgroundColor: theme.colors.action.secondary,
      borderColor: theme.colors.action.secondaryBorder,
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
      minHeight: theme.space.touchMin + theme.space[2],
      paddingHorizontal: theme.space[5],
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

export function buttonContentColor(
  variant: 'primary' | 'secondary' | 'quiet' | 'danger',
  theme: ResolvedTheme,
): string {
  switch (variant) {
    case 'primary':
      return theme.colors.action.onPrimary;
    case 'quiet':
      return theme.colors.action.primary;
    case 'danger':
      return theme.colors.feedback.danger;
    case 'secondary':
      return theme.colors.text.default;
  }
}
