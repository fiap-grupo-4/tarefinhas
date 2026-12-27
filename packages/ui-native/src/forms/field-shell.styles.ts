import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createFieldShellStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    field: {
      gap: theme.space[2],
    },
    label: {
      color: theme.colors.text.default,
    },
    required: {
      color: theme.colors.feedback.danger,
    },
    helper: {
      color: theme.colors.text.muted,
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[2],
    },
    error: {
      flexShrink: 1,
      color: theme.colors.feedback.danger,
    },
  });
}
