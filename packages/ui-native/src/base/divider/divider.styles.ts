import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createDividerStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    divider: {
      backgroundColor: theme.colors.border.default,
    },
  });
}
