import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createToastStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      maxWidth: 448,
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderLeftWidth: theme.space[1],
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.page,
      elevation: 2,
      shadowColor: '#000',
      shadowOpacity: 0.1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
    },
    message: {
      flex: 1,
      color: theme.colors.text.default,
    },
  });
}
