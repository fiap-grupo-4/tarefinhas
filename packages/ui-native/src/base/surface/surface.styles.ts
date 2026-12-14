import { StyleSheet, type ViewStyle } from 'react-native';
import type { ResolvedTheme } from '@app/tokens';

function parseShadowCard(
  shadowCard: string,
):
  | Pick<ViewStyle, 'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius' | 'elevation'>
  | undefined {
  if (shadowCard === 'none') {
    return undefined;
  }

  const match = /(\d+)px\s+(\d+)px\s+(\d+)px\s+rgb\((\d+)\s+(\d+)\s+(\d+)\s+\/\s+(\d+%?)\)/.exec(
    shadowCard,
  );
  if (!match) {
    return undefined;
  }

  const offsetY = match[2]!;
  const blur = match[3]!;
  const r = match[4]!;
  const g = match[5]!;
  const b = match[6]!;
  const alphaRaw = match[7]!;
  const alpha = alphaRaw.endsWith('%') ? parseInt(alphaRaw, 10) / 100 : parseFloat(alphaRaw);

  return {
    shadowOffset: { width: 0, height: parseInt(offsetY, 10) },
    shadowRadius: parseInt(blur, 10),
    shadowColor: `rgba(${r}, ${g}, ${b}, ${alpha})`,
    shadowOpacity: alpha,
    elevation: parseInt(offsetY, 10),
  };
}

export function createSurfaceStyles(theme: ResolvedTheme) {
  const shadow = parseShadowCard(theme.shape.shadowCard);

  return StyleSheet.create({
    surface: {
      backgroundColor: theme.colors.surface.card,
      borderColor: theme.colors.border.default,
      borderWidth: theme.shape.borderWidth,
      borderRadius: theme.shape.radius.card,
    },
    elevated: shadow ?? {},
  });
}
