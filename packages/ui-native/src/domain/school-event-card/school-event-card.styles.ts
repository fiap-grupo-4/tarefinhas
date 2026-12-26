import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSchoolEventCardStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      gap: theme.space[3],
      padding: theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    iconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.pastel.sky,
    },
    content: {
      flex: 1,
      gap: theme.space[1],
    },
    kind: {
      color: theme.colors.feedback.info,
    },
    title: {
      color: theme.colors.text.default,
    },
    description: {
      color: theme.colors.text.default,
    },
    date: {
      color: theme.colors.text.muted,
    },
  });
}
