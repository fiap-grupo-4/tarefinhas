import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createListItemStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[2],
      borderBottomWidth: theme.shape.borderWidth,
      borderBottomColor: theme.colors.border.default,
    },
    pressed: {
      backgroundColor: theme.colors.surface.muted,
    },
    text: {
      flex: 1,
      gap: theme.space[1],
    },
    title: {
      color: theme.colors.text.default,
      fontWeight: '600',
    },
    description: {
      color: theme.colors.text.muted,
    },
  });
}
