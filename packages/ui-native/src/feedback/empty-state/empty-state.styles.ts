import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createEmptyStateStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    empty: {
      alignItems: 'center',
      gap: theme.space[3],
      paddingHorizontal: theme.space[5],
      paddingVertical: theme.space[6],
      borderWidth: theme.shape.borderWidth,
      borderStyle: 'dashed',
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    title: {
      color: theme.colors.text.default,
      textAlign: 'center',
      maxWidth: 320,
    },
    description: {
      color: theme.colors.text.muted,
      textAlign: 'center',
      maxWidth: 320,
    },
  });
}
