import type { ResolvedTheme } from '@app/tokens';
import type { TextVariant } from '@app/ui-contracts';
import type { TextStyle } from 'react-native';
import {
  nativeFontFamilies,
  nativeRoundedHeadingFamilies,
  type NativeFontWeight,
} from './font-families';

interface VariantConfig {
  weight: NativeFontWeight;
  heading: boolean;
}

const variantConfig: Record<TextVariant, VariantConfig> = {
  display: { weight: 'extrabold', heading: true },
  title: { weight: 'bold', heading: true },
  subtitle: { weight: 'bold', heading: true },
  body: { weight: 'regular', heading: false },
  label: { weight: 'semibold', heading: false },
  caption: { weight: 'regular', heading: false },
};

function lineHeightFor(variant: TextVariant, theme: ResolvedTheme): number {
  const variants = theme.typography.variantLineHeight;
  if (variant in variants) return variants[variant as keyof typeof variants];
  return theme.typography.lineHeight[theme.fontFamily];
}

export function fontFamilyFor(
  weight: NativeFontWeight,
  theme: ResolvedTheme,
  heading = false,
): string {
  if (heading && theme.typography.roundedHeadings) return nativeRoundedHeadingFamilies[weight];
  return nativeFontFamilies[theme.fontFamily][weight];
}

export function actionWeight(theme: ResolvedTheme): NativeFontWeight {
  return theme.typography.actionWeight >= 800 ? 'extrabold' : 'bold';
}

export function textStyle(
  variant: TextVariant,
  theme: ResolvedTheme,
  weight?: NativeFontWeight,
): TextStyle {
  const config = variantConfig[variant];
  const size = theme.typography.fontSize[variant];

  return {
    fontFamily: fontFamilyFor(weight ?? config.weight, theme, config.heading),
    fontSize: size,
    lineHeight: size * lineHeightFor(variant, theme),
    letterSpacing: theme.typography.letterSpacing[theme.fontFamily] * size,
  };
}
