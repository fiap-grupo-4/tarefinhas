import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createVisualTimerStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    wrapper: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.space[2],
    },
    value: {
      color: theme.colors.text.default,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
  });
}
