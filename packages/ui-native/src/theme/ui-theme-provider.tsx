import { createContext, useContext, type ReactNode } from 'react';
import type { ResolvedTheme } from '@app/tokens';

interface UiThemeContextValue {
  theme: ResolvedTheme;
}

const UiThemeContext = createContext<UiThemeContextValue | null>(null);

export interface UiThemeProviderProps {
  theme: ResolvedTheme;
  children: ReactNode;
}

export function UiThemeProvider({ theme, children }: UiThemeProviderProps) {
  return <UiThemeContext.Provider value={{ theme }}>{children}</UiThemeContext.Provider>;
}

export function useUiTheme(): ResolvedTheme {
  const context = useContext(UiThemeContext);
  if (!context) {
    throw new Error('useUiTheme must be used inside UiThemeProvider');
  }
  return context.theme;
}
