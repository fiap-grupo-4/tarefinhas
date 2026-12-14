import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createToastViewportStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    viewport: {
      position: 'absolute',
      right: theme.space[4],
      bottom: theme.space[4],
      left: theme.space[4],
      gap: theme.space[2],
    },
  });
}
