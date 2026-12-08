import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@app/tokens/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tarefinhas',
  description: 'A rotina da família, no ritmo de cada um.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
