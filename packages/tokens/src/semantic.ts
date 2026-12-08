import { primitives } from './primitives';

export const semantic = {
  space: {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 24,
    6: 32,
    7: 48,
    8: 64,
    touchMin: 48,
    touchChildMin: 56,
    touchGap: 8,
  },
  typography: {
    size: primitives.fontSize,
    weight: primitives.fontWeight,
    family: {
      default: 'Nunito Sans',
      readable: 'Atkinson Hyperlegible',
      dyslexia: 'OpenDyslexic',
    },
    lineHeight: { default: 1.5, readable: 1.6, dyslexia: 1.7 },
    letterSpacing: { default: 0, readable: 0.02, dyslexia: 0.05 },
    wordSpacing: { default: 0, readable: 0, dyslexia: 0.15 },
    maxLineLength: 65,
  },
  shape: {
    radius: primitives.radius,
    borderWidth: primitives.border.standard,
    focusWidth: primitives.focus.width,
    focusOffset: primitives.focus.offset,
    shadowCard: '0 2px 8px rgb(27 31 59 / 8%)',
  },
  motion: {
    duration: primitives.motion,
    curve: 'ease-out',
    enabled: 1,
  },
  density: 'standard',
  sound: { enabled: 1 },
  breakpoint: primitives.breakpoint,
} as const;
