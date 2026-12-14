import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createIconPickerStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    group: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.space[2],
    },
    option: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.card,
    },
    optionSelected: {
      borderColor: theme.colors.action.primary,
      backgroundColor: theme.colors.surface.page,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
