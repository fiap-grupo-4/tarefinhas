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
      borderBottomColor: theme.colors.border.subtle,
    },
    pressed: {
      opacity: 0.85,
    },
    text: {
      flex: 1,
      gap: theme.space[1],
    },
    title: {
      color: theme.colors.text.default,
    },
    description: {
      color: theme.colors.text.muted,
    },
  });
}
