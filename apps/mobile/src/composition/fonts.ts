import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import {
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
} from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import type { FontFamily } from '@app/tokens';
import openDyslexicBold from '../../../../packages/tokens/assets/fonts/OpenDyslexic-Bold.otf';
import openDyslexicRegular from '../../../../packages/tokens/assets/fonts/OpenDyslexic-Regular.otf';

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
} as const;

export type NativeFontWeight = keyof (typeof nativeFontFamilies)[FontFamily];

export function useAppFonts() {
  return useFonts({
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
    OpenDyslexic_400Regular: openDyslexicRegular,
    OpenDyslexic_700Bold: openDyslexicBold,
  });
}
