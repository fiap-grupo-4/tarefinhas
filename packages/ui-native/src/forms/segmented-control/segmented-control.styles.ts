import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSegmentedControlStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    group: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      flexWrap: 'wrap',
      gap: theme.space[2],
    },
    option: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.button,
      backgroundColor: theme.colors.surface.page,
    },
    optionSelected: {
      borderWidth: theme.shape.focusWidth,
      borderColor: theme.colors.action.primary,
      backgroundColor: theme.colors.surface.muted,
    },
    optionText: {
      color: theme.colors.text.default,
    },
    optionTextSelected: {
      color: theme.colors.text.default,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.55,
    },
  });
}
