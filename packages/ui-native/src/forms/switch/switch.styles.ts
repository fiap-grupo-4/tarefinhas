import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSwitchStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    field: {
      gap: theme.space[1],
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.space[3],
      minHeight: theme.space.touchMin,
    },
    label: {
      flex: 1,
      color: theme.colors.text.default,
    },
    required: {
      color: theme.colors.feedback.danger,
    },
    track: {
      width: theme.space[8],
      height: theme.space[6],
      justifyContent: 'center',
      padding: theme.space[1],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.muted,
    },
    trackOn: {
      borderColor: theme.colors.action.primary,
      backgroundColor: theme.colors.action.primary,
    },
    thumb: {
      width: theme.space[4],
      height: theme.space[4],
      borderRadius: theme.space[4] / 2,
      backgroundColor: theme.colors.surface.page,
    },
    thumbOn: {
      alignSelf: 'flex-end',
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
