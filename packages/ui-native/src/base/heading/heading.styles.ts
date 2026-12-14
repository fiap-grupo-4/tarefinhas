import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createHeadingStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    heading: {
      color: theme.colors.text.default,
    },
  });
}
