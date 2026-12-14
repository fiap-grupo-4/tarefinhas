import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSegmentedControlStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    group: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      gap: theme.space[1],
      padding: theme.space[1],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.muted,
    },
    option: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: theme.space.touchMin - theme.space[2],
      paddingHorizontal: theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: 'transparent',
      borderRadius: theme.shape.radius.field,
      backgroundColor: 'transparent',
    },
    optionSelected: {
      borderColor: theme.colors.action.primary,
      backgroundColor: theme.colors.surface.page,
    },
    optionText: {
      color: theme.colors.text.default,
    },
    optionTextSelected: {
      color: theme.colors.action.primary,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.6,
    },
  });
}
