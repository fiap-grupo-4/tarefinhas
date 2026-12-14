import type { FontFamily } from '@app/tokens';

export type NativeFontWeight = 'regular' | 'semibold' | 'bold' | 'extrabold';

export const nativeFontFamilies = {
  default: {
    regular: 'NunitoSans_400Regular',
    semibold: 'NunitoSans_600SemiBold',
    bold: 'NunitoSans_700Bold',
    extrabold: 'NunitoSans_800ExtraBold',
  },
  readable: {
    regular: 'AtkinsonHyperlegible_400Regular',
    semibold: 'AtkinsonHyperlegible_700Bold',
    bold: 'AtkinsonHyperlegible_700Bold',
    extrabold: 'AtkinsonHyperlegible_700Bold',
  },
  dyslexia: {
    regular: 'OpenDyslexic_400Regular',
    semibold: 'OpenDyslexic_700Bold',
    bold: 'OpenDyslexic_700Bold',
    extrabold: 'OpenDyslexic_700Bold',
  },
} as const satisfies Record<FontFamily, Record<NativeFontWeight, string>>;
