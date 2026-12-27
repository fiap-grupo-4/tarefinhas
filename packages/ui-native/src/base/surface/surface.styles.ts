import { StyleSheet } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';
import type { SurfaceTone } from '@app/ui-contracts';
import { shadowStyle } from '../../theme/shadow';

export function surfaceToneColor(tone: SurfaceTone, theme: ResolvedTheme): string {
  if (tone === 'card') return theme.colors.surface.card;
  if (tone === 'page') return theme.colors.surface.page;
  return theme.colors.surface.pastel[tone];
}

export function createSurfaceStyles(theme: ResolvedTheme) {
  return StyleSheet.create({
    surface: {
      backgroundColor: theme.colors.surface.card,
      borderColor: theme.colors.border.subtle,
      borderWidth: theme.shape.borderWidth,
      borderRadius: theme.shape.radius.card,
    },
    elevated: shadowStyle(theme.shape.shadow.card),
  });
}
