import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { resolveTheme } from '@app/tokens';
import '@app/tokens/styles.css';
import { Providers } from '@/composition/providers';
import { ThemeProvider } from '@/composition/theme-provider';
import { parseThemePreferences, themeCookieName } from '@/composition/theme-cookie';
import { atkinsonHyperlegible, nunito, nunitoSans, openDyslexic } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Tarefinhas', template: '%s | Tarefinhas' },
  description: 'A rotina da família, no ritmo de cada um.',
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const cookieStore = await cookies();
  const preferences = parseThemePreferences(cookieStore.get(themeCookieName)?.value);
  const resolved = resolveTheme(preferences);
  const fontClasses = [
    nunitoSans.variable,
    nunito.variable,
    atkinsonHyperlegible.variable,
    openDyslexic.variable,
  ].join(' ');

  return (
    <html
      lang="pt-BR"
      className={fontClasses}
      data-area={resolved.area}
      data-theme={preferences.theme}
      data-contrast={resolved.contrast}
      data-font={resolved.fontFamily}
      data-font-level={String(resolved.fontLevel)}
      data-complexity={resolved.complexity}
      data-motion={
        preferences.reducedMotion === undefined
          ? undefined
          : resolved.reducedMotion
            ? 'reduced'
            : 'enabled'
      }
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider initialPreferences={preferences}>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
