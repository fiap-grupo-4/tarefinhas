import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSkeletonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      backgroundColor: theme.colors.surface.muted,
    },
    text: {
      width: '100%',
      height: theme.typography.fontSize.body,
      borderRadius: theme.shape.radius.field,
    },
    rect: {
      width: '100%',
      height: theme.space[8] * 2,
      borderRadius: theme.shape.radius.card,
    },
    circle: {
      width: theme.space[8] * 1.25,
      height: theme.space[8] * 1.25,
      borderRadius: theme.space[8],
    },
  });
}
