import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import {
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import {
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
  NunitoSans_900Black,
} from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import { nativeFontFamilies } from '@app/ui-native';
import openDyslexicBold from '../../../../packages/tokens/assets/fonts/OpenDyslexic-Bold.otf';
import openDyslexicRegular from '../../../../packages/tokens/assets/fonts/OpenDyslexic-Regular.otf';

export { nativeFontFamilies };
export type { NativeFontWeight } from '@app/ui-native';

export function useAppFonts() {
  return useFonts({
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    NunitoSans_900Black,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
    OpenDyslexic_400Regular: openDyslexicRegular,
    OpenDyslexic_700Bold: openDyslexicBold,
  });
}
