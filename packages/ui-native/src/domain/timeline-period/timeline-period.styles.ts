import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createTimelinePeriodStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[2],
      paddingBottom: theme.space[2],
      borderBottomWidth: theme.space[1],
      borderBottomColor: theme.colors.border.default,
    },
    label: {
      color: theme.colors.text.default,
    },
    summary: {
      marginLeft: 'auto',
      color: theme.colors.text.muted,
    },
    body: {
      gap: theme.space[2],
      paddingTop: theme.space[3],
    },
  });
}
