import { Atkinson_Hyperlegible, Nunito, Nunito_Sans } from 'next/font/google';
import localFont from 'next/font/local';

export const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-nunito',
  display: 'swap',
});

export const nunito = Nunito({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-nunito-rounded',
  display: 'swap',
});

export const atkinsonHyperlegible = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-atkinson',
  display: 'swap',
});

export const openDyslexic = localFont({
  src: [
    {
      path: '../../../../packages/tokens/assets/fonts/OpenDyslexic-Regular.otf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../../../packages/tokens/assets/fonts/OpenDyslexic-Bold.otf',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-opendyslexic',
  display: 'swap',
});
