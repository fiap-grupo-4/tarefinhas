import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createCheckboxStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    field: {
      gap: theme.space[1],
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      minHeight: theme.space.touchMin,
    },
    box: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space[6],
      height: theme.space[6],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.card,
    },
    boxChecked: {
      borderColor: theme.colors.action.primary,
      backgroundColor: theme.colors.action.primary,
    },
    label: {
      flex: 1,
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
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
