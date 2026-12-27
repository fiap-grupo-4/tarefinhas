import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSelectStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    control: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.space[2],
    },
    scrim: {
      flex: 1,
      justifyContent: 'center',
      padding: theme.space[5],
      backgroundColor: theme.colors.overlay.scrim,
    },
    sheet: {
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
      overflow: 'hidden',
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.space[2],
      minHeight: theme.space.touchMin,
      paddingHorizontal: theme.space[4],
      paddingVertical: theme.space[2],
    },
    optionPressed: {
      backgroundColor: theme.colors.surface.muted,
    },
  });
}
