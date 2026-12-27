import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createTimelinePeriodStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    container: {
      gap: theme.space[3],
    },
    header: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.space[2],
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.chip,
    },
    label: {
      color: theme.colors.text.default,
    },
    summary: {
      marginLeft: 'auto',
      color: theme.colors.text.default,
    },
    body: {
      gap: theme.space[3],
    },
  });
}
