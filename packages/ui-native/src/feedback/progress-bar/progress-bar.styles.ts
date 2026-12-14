import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createProgressBarStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
    },
    track: {
      flex: 1,
      height: theme.space[2],
      overflow: 'hidden',
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.muted,
    },
    fill: {
      height: '100%',
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.action.primary,
    },
    valueText: {
      color: theme.colors.text.muted,
    },
  });
}
