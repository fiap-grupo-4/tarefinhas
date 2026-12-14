import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createTabBarStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    tabBar: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      gap: theme.space[2],
      paddingHorizontal: theme.space[3],
      paddingVertical: theme.space[2],
      borderTopWidth: theme.shape.borderWidth,
      borderTopColor: theme.colors.border.default,
      backgroundColor: theme.colors.surface.card,
    },
    item: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.space[1],
      minHeight: theme.space.touchMin,
      minWidth: theme.space.touchMin,
      paddingHorizontal: theme.space[2],
      paddingVertical: theme.space[1],
      borderRadius: theme.shape.radius.field,
    },
    pressed: {
      opacity: 0.85,
    },
    activeLabel: {
      fontWeight: 'bold',
    },
    badge: {
      position: 'absolute',
      top: -theme.space[1],
      right: -theme.space[3],
      minWidth: theme.space[4],
      paddingHorizontal: theme.space[1],
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.feedback.danger,
    },
    badgeText: {
      color: theme.colors.action.onPrimary,
      fontWeight: 'bold',
      textAlign: 'center',
    },
  });
}
