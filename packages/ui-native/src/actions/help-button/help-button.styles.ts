import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createHelpButtonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.space[3],
      minHeight: theme.space.touchChildMin,
      paddingHorizontal: theme.space[5],
      paddingVertical: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    label: {
      color: theme.colors.text.default,
      fontWeight: '700',
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
