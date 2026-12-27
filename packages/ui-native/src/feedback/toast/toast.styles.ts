import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';
import { shadowStyle } from '../../theme/shadow';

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
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
      ...shadowStyle(theme.shape.shadow.lift),
    },
    message: {
      flex: 1,
      color: theme.colors.text.default,
    },
  });
}
