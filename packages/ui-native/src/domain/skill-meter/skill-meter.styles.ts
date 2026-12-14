import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

export function createSkillMeterStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    meter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space[3],
      padding: theme.space[3],
      borderWidth: theme.shape.borderWidth,
      borderColor: theme.colors.border.default,
      borderRadius: theme.shape.radius.card,
      backgroundColor: theme.colors.surface.card,
    },
    iconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.space.touchMin,
      height: theme.space.touchMin,
      borderRadius: theme.shape.radius.field,
      backgroundColor: theme.colors.surface.muted,
    },
    content: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: theme.space[2],
      marginBottom: theme.space[1],
    },
    name: {
      color: theme.colors.text.default,
      fontWeight: '600',
    },
    level: {
      color: theme.colors.text.muted,
      fontWeight: '700',
    },
  });
}
