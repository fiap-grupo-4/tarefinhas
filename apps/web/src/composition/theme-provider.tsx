'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  resolveTheme,
  type ResolvedTheme,
  type SystemPreferences,
  type ThemePreferences,
} from '@app/tokens';
import { SimpleModeContext } from '@/shared/use-simple-mode';
import { serializeThemePreferences, themeCookieName } from './theme-cookie';

interface ThemeContextValue {
  preferences: ThemePreferences;
  theme: ResolvedTheme;
  updatePreferences: (patch: Partial<ThemePreferences>) => void;
  /** Puts exactly this look in place: nothing from the previous look survives. */
  replacePreferences: (next: ThemePreferences) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  children,
  initialPreferences,
}: {
  children: ReactNode;
  initialPreferences: ThemePreferences;
}) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [system, setSystem] = useState<SystemPreferences>({});
  const firstRender = useRef(true);
  const theme = useMemo(() => resolveTheme(preferences, system), [preferences, system]);

  useEffect(() => {
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setSystem({
        colorScheme: colorScheme.matches ? 'dark' : 'light',
        reducedMotion: reducedMotion.matches,
        fontScale: 1,
      });
    };
    update();
    colorScheme.addEventListener('change', update);
    reducedMotion.addEventListener('change', update);
    return () => {
      colorScheme.removeEventListener('change', update);
      reducedMotion.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    for (const [attribute, value] of Object.entries(theme.attributes)) {
      document.documentElement.setAttribute(attribute, value);
    }
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const secure = window.location.protocol === 'https:' ? '; secure' : '';
    document.cookie = `${themeCookieName}=${serializeThemePreferences(preferences)}; path=/; max-age=31536000; samesite=lax${secure}`;
  }, [preferences, theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preferences,
      theme,
      updatePreferences: (patch) => setPreferences((current) => ({ ...current, ...patch })),
      replacePreferences: (next) => setPreferences(next),
    }),
    [preferences, theme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <SimpleModeContext.Provider value={theme.complexity === 'simple'}>
        {children}
      </SimpleModeContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
