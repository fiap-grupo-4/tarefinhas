import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createTextStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    text: {
      color: theme.colors.text.default,
    },
    caption: {
      color: theme.colors.text.muted,
    },
  });
}
