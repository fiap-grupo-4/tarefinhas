import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createStatusPillStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.space[1],
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[1] / 2,
      borderWidth: theme.shape.borderWidth,
      borderRadius: theme.shape.radius.pill,
    },
  });
}
