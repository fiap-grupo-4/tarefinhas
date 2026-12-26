import type { FontFamily } from '@app/tokens';

export type NativeFontWeight = 'regular' | 'semibold' | 'bold' | 'extrabold' | 'black';

export const nativeFontFamilies = {
  default: {
    regular: 'NunitoSans_400Regular',
    semibold: 'NunitoSans_600SemiBold',
    bold: 'NunitoSans_700Bold',
    extrabold: 'NunitoSans_800ExtraBold',
    black: 'NunitoSans_900Black',
  },
  readable: {
    regular: 'AtkinsonHyperlegible_400Regular',
    semibold: 'AtkinsonHyperlegible_700Bold',
    bold: 'AtkinsonHyperlegible_700Bold',
    extrabold: 'AtkinsonHyperlegible_700Bold',
    black: 'AtkinsonHyperlegible_700Bold',
  },
  dyslexia: {
    regular: 'OpenDyslexic_400Regular',
    semibold: 'OpenDyslexic_700Bold',
    bold: 'OpenDyslexic_700Bold',
    extrabold: 'OpenDyslexic_700Bold',
    black: 'OpenDyslexic_700Bold',
  },
} as const satisfies Record<FontFamily, Record<NativeFontWeight, string>>;

/** Rounded Nunito, used for child-area headings with the default font. */
export const nativeRoundedHeadingFamilies = {
  regular: 'Nunito_700Bold',
  semibold: 'Nunito_700Bold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const satisfies Record<NativeFontWeight, string>;
