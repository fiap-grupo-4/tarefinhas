import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';
import { shadowStyle } from '../../theme/shadow';

export function createTaskCardStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.space[3],
      padding: theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
      ...shadowStyle(theme.shape.shadow.card),
    },
    highlighted: {
      borderColor: theme.colors.focus.outline,
      backgroundColor: theme.colors.surface.pastel.peach,
    },
    pressed: {
      opacity: 0.85,
    },
    iconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.card,
    },
    content: {
      flex: 1,
      minWidth: 160,
      gap: theme.space[1],
    },
    meta: {
      color: theme.colors.text.muted,
    },
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.space[2],
    },
    points: {
      color: theme.colors.accent.points,
    },
  });
}
