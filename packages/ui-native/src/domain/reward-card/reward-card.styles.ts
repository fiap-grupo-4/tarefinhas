import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createRewardCardStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      padding: theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    image: {
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.card,
    },
    iconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.pastel.rose,
    },
    content: {
      flex: 1,
    },
    title: {
      color: theme.colors.text.default,
    },
    cost: {
      color: theme.colors.accent.points,
    },
    missing: {
      color: theme.colors.text.muted,
    },
  });
}
