import { view } from './storybook.requires';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppFonts } from '@/composition/fonts';

const StorybookUIRoot = view.getStorybookUI({
  storage: {
    getItem: AsyncStorage.getItem,
    setItem: AsyncStorage.setItem,
  },
});

export default function Storybook() {
  const [fontsLoaded] = useAppFonts();
  if (!fontsLoaded) {
    return null;
  }
  return <StorybookUIRoot />;
}
