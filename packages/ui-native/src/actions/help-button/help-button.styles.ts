import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createHelpButtonStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.space[2],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[5],
      paddingVertical: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.action.helpBorder,
      borderRadius: theme.shape.radius.button,
      backgroundColor: theme.colors.action.help,
    },
    label: {
      color: theme.colors.action.onHelp,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.55,
      borderStyle: 'dashed',
    },
  });
}
