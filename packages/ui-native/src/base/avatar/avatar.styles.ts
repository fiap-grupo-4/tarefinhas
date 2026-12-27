import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createAvatarStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface.pastel.lavender,
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    image: {
      resizeMode: 'cover',
    },
    label: {
      color: theme.colors.text.default,
    },
  });
}
