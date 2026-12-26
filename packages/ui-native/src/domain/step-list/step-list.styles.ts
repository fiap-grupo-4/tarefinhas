import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createStepListStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    list: {
      gap: theme.space[2],
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.chip,
      backgroundColor: theme.colors.surface.card,
    },
    pressed: {
      opacity: 0.85,
    },
    current: {
      borderWidth: 2,
      borderColor: theme.colors.focus.outline,
    },
    marker: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space[6],
      height: theme.space[6],
      borderWidth: 2,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.card,
    },
    markerCurrent: {
      borderColor: theme.colors.focus.outline,
      backgroundColor: theme.colors.focus.outline,
    },
    markerDone: {
      borderColor: theme.colors.feedback.success,
      backgroundColor: theme.colors.feedback.successSurface,
    },
    markerText: {
      color: theme.colors.text.default,
    },
    markerTextCurrent: {
      color: theme.colors.surface.card,
    },
    label: {
      flex: 1,
      color: theme.colors.text.default,
    },
    labelDone: {
      color: theme.colors.text.muted,
    },
  });
}
