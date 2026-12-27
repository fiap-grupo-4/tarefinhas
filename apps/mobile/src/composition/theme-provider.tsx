import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, PixelRatio, useColorScheme } from 'react-native';
import {
  resolveTheme,
  type Area,
  type ResolvedTheme,
  type SystemPreferences,
  type ThemePreferences,
} from '@app/tokens';
import { UiThemeProvider } from '@app/ui-native';
import { useAppFonts } from './fonts';
import { loadThemePreferences, saveThemePreferences } from './theme-storage';

interface ThemeContextValue {
  preferences: ThemePreferences;
  theme: ResolvedTheme;
  updatePreferences: (patch: Partial<ThemePreferences>) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  area = 'guardian',
  children,
}: {
  area?: Area;
  children: ReactNode;
}) {
  const [preferences, setPreferences] = useState<ThemePreferences>({});
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [system, setSystem] = useState<Omit<SystemPreferences, 'colorScheme'>>({});
  const [fontsLoaded, fontError] = useAppFonts();
  const colorScheme = useColorScheme();

  useEffect(() => {
    void loadThemePreferences().then((stored) => {
      setPreferences(stored);
      setPreferencesLoaded(true);
    });
  }, []);

  useEffect(() => {
    const updateMotion = (reducedMotion: boolean) => {
      setSystem((current) => ({ ...current, reducedMotion }));
    };
    const updateFontScale = () => {
      setSystem((current) => ({ ...current, fontScale: PixelRatio.getFontScale() }));
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(updateMotion);
    updateFontScale();
    const motionSubscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      updateMotion,
    );
    const appSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') updateFontScale();
    });
    return () => {
      motionSubscription.remove();
      appSubscription.remove();
    };
  }, []);

  const theme = useMemo(
    () => resolveTheme(preferences, { ...system, colorScheme: colorScheme ?? 'light' }, area),
    [preferences, system, colorScheme, area],
  );
  const value = useMemo<ThemeContextValue>(
    () => ({
      preferences,
      theme,
      updatePreferences: (patch) => {
        setPreferences((current) => {
          const next = { ...current, ...patch };
          void saveThemePreferences(next);
          return next;
        });
      },
    }),
    [preferences, theme],
  );

  if (!preferencesLoaded || (!fontsLoaded && !fontError)) return null;
  return (
    <ThemeContext.Provider value={value}>
      <UiThemeProvider theme={theme}>{children}</UiThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
