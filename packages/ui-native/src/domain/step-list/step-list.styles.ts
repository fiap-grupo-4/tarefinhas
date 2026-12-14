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
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.card,
    },
    pressed: {
      backgroundColor: theme.colors.surface.muted,
    },
    current: {
      borderColor: theme.colors.action.primary,
    },
    marker: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space[5],
      height: theme.space[5],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.space[5],
    },
    markerDone: {
      borderColor: theme.colors.feedback.success,
      backgroundColor: theme.colors.feedback.success,
    },
    markerText: {
      color: theme.colors.text.muted,
      fontWeight: '700',
    },
    label: {
      flex: 1,
      color: theme.colors.text.default,
    },
    labelDone: {
      color: theme.colors.text.muted,
      textDecorationLine: 'line-through',
    },
  });
}
