import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createChoiceCardStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      padding: theme.space[4],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.subtle,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    selected: {
      borderColor: theme.colors.focus.outline,
      borderWidth: theme.shape.focusWidth,
      padding: theme.space[4] - theme.shape.focusWidth + theme.shape.borderWidth,
    },
    pressed: {
      opacity: 0.85,
    },
    iconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.pill,
      backgroundColor: theme.colors.surface.pastel.lavender,
    },
    content: {
      flex: 1,
      gap: theme.space[1],
    },
    title: {
      color: theme.colors.text.default,
    },
    description: {
      color: theme.colors.text.muted,
    },
    order: {
      color: theme.colors.text.muted,
    },
    movers: {
      flexDirection: 'row',
      gap: theme.space[1],
    },
  });
}
