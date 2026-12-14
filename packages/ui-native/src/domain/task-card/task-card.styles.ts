import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createTaskCardStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      padding: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    highlighted: {
      borderColor: theme.colors.action.primary,
      borderWidth: theme.space[1],
      padding: theme.space[3] - theme.space[1] + theme.shape.borderWidth,
    },
    pressed: {
      backgroundColor: theme.colors.surface.muted,
    },
    iconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.muted,
    },
    content: {
      flex: 1,
      gap: theme.space[1],
    },
    title: {
      color: theme.colors.text.default,
      fontWeight: '600',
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
      fontWeight: '700',
    },
  });
}
