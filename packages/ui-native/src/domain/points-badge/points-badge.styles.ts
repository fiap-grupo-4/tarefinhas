import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createPointsBadgeStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.space[1],
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[1] / 2,
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.accent.points,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.pastel.peach,
    },
    points: {
      color: theme.colors.accent.points,
      fontVariant: ['tabular-nums'],
    },
  });
}
