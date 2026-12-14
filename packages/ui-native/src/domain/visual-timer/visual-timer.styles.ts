import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createVisualTimerStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    wrapper: {
      gap: theme.space[2],
    },
    track: {
      height: theme.space[4],
      overflow: 'hidden',
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.muted,
    },
    fill: {
      height: '100%',
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.feedback.info,
    },
    value: {
      color: theme.colors.text.default,
      textAlign: 'center',
    },
  });
}
