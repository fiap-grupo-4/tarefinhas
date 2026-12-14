import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createStackStyles(_theme: ResolvedTheme) {
  return StyleSheet.create({
    stack: {
      display: 'flex',
    },
  });
}
