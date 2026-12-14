import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createDialogStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    scrim: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.space[4],
      backgroundColor: theme.colors.overlay.scrim,
    },
    dialog: {
      width: '100%',
      maxWidth: 448,
      padding: theme.space[5],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.page,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: theme.space[3],
    },
    title: {
      flex: 1,
      color: theme.colors.text.default,
    },
    description: {
      marginTop: theme.space[2],
      color: theme.colors.text.muted,
    },
    body: {
      marginTop: theme.space[4],
    },
    actions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: theme.space[3],
      marginTop: theme.space[5],
    },
  });
}
