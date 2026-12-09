import { Stack } from 'expo-router';
import { ThemeProvider } from '@/composition/theme-provider';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}
