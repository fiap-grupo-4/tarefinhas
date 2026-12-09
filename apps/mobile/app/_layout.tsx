import { Stack } from 'expo-router';
import { ThemeProvider } from '@/composition/theme-provider';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="storybook" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
