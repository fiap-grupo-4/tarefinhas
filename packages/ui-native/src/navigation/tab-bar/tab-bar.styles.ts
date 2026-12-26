import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';
import { shadowStyle } from '../../theme/shadow';

export function createTabBarStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    tabBar: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.space[2],
      padding: theme.space[2],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
      ...shadowStyle(theme.shape.shadow.card),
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
      borderWidth: theme.shape.borderWidth,
      borderColor: 'transparent',
      borderRadius: theme.shape.radius.button,
    },
    active: {
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.muted,
    },
    pressed: {
      opacity: 0.85,
    },
    badge: {
      position: 'absolute',
      top: -theme.space[1],
      right: -theme.space[3],
      minWidth: theme.space[5],
      paddingHorizontal: theme.space[2],
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.action.primary,
    },
    badgeText: {
      color: theme.colors.action.onPrimary,
      textAlign: 'center',
    },
  });
}
