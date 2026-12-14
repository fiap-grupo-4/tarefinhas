import type { ResolvedTheme } from '@app/tokens';
import type { TextVariant } from '@app/ui-contracts';
import type { TextStyle } from 'react-native';
import { nativeFontFamilies, type NativeFontWeight } from './font-families';

interface VariantConfig {
  size: keyof ResolvedTheme['typography']['fontSize'];
  weight: NativeFontWeight;
}

const variantConfig: Record<TextVariant, VariantConfig> = {
  display: { size: 'display', weight: 'extrabold' },
  title: { size: 'title', weight: 'bold' },
  subtitle: { size: 'subtitle', weight: 'bold' },
  body: { size: 'body', weight: 'regular' },
  bodyChild: { size: 'bodyChild', weight: 'regular' },
  label: { size: 'label', weight: 'semibold' },
  caption: { size: 'caption', weight: 'regular' },
};

export function textStyle(variant: TextVariant, theme: ResolvedTheme): TextStyle {
  const config = variantConfig[variant];
  const fonts = nativeFontFamilies[theme.fontFamily];
  const size = theme.typography.fontSize[config.size];

  return {
    fontFamily: fonts[config.weight],
    fontSize: size,
    lineHeight: size * theme.typography.lineHeight[theme.fontFamily],
    letterSpacing: theme.typography.letterSpacing[theme.fontFamily],
  };
}
