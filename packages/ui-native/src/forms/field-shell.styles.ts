import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createFieldShellStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    field: {
      gap: theme.space[1],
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
    error: {
      color: theme.colors.feedback.danger,
      fontWeight: '600',
    },
  });
}
