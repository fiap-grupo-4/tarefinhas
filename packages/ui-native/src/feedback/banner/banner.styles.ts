import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createBannerStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.space[3],
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    content: {
      flex: 1,
      gap: theme.space[2],
    },
    title: {
      color: theme.colors.text.default,
    },
    message: {
      color: theme.colors.text.default,
    },
  });
}
