import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSkeletonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      backgroundColor: theme.colors.surface.skeleton,
    },
    high: {
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: theme.colors.border.default,
      backgroundColor: 'transparent',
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
      borderRadius: theme.shape.radius.pill,
    },
  });
}
