import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createTopBarStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.space[3],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[2],
      borderBottomWidth: theme.shape.borderWidth,
      borderBottomColor: theme.colors.border.default,
      backgroundColor: theme.colors.surface.page,
    },
    start: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[2],
    },
    title: {
      flexShrink: 1,
      color: theme.colors.text.default,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[1],
    },
  });
}
