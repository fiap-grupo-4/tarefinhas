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
      height: theme.space[3],
      overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.card,
    },
    fill: {
      height: '100%',
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.focus.outline,
    },
    valueText: {
      color: theme.colors.text.default,
    },
  });
}
