import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createEmptyStateStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    empty: {
      alignItems: 'center',
      gap: theme.space[3],
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[8],
    },
    title: {
      color: theme.colors.text.default,
      textAlign: 'center',
    },
    description: {
      color: theme.colors.text.muted,
      textAlign: 'center',
      maxWidth: 384,
    },
  });
}
