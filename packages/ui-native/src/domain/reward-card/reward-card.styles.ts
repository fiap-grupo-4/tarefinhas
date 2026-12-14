import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createRewardCardStyles(theme: ResolvedTheme) {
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
    image: {
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.field,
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
    },
    title: {
      color: theme.colors.text.default,
      fontWeight: '600',
    },
    cost: {
      color: theme.colors.accent.points,
      fontWeight: '700',
    },
    missing: {
      color: theme.colors.feedback.attention,
    },
  });
}
