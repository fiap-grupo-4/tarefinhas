import { primitives } from './primitives';

const areaShape = {
  guardian: {
    radius: {
      field: primitives.radius.field,
      button: primitives.radius.button,
      card: primitives.radius.card,
      chip: primitives.radius.pill,
      pill: primitives.radius.pill,
    },
    borderWidth: primitives.border.standard,
    borderWidthHigh: primitives.border.strong,
  },
  child: {
    radius: {
      field: primitives.radius.chip,
      button: primitives.radius.pill,
      card: primitives.radius.cardChild,
      chip: primitives.radius.chip,
      pill: primitives.radius.pill,
    },
    borderWidth: primitives.border.strong,
    borderWidthHigh: primitives.border.strong,
  },
} as const;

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
    touchGap: 8,
  },
  touch: primitives.touch,
  typography: {
    size: {
      guardian: {
        display: primitives.fontSize.display,
        title: primitives.fontSize.title,
        subtitle: primitives.fontSize.subtitle,
        body: primitives.fontSize.body,
        label: primitives.fontSize.label,
        caption: primitives.fontSize.caption,
      },
      child: {
        display: primitives.fontSize.display,
        title: primitives.fontSize.title,
        subtitle: primitives.fontSize.subtitle,
        body: primitives.fontSize.bodyChild,
        label: primitives.fontSize.labelChild,
        caption: primitives.fontSize.caption,
      },
    },
    weight: primitives.fontWeight,
    actionWeight: {
      guardian: primitives.fontWeight.bold,
      child: primitives.fontWeight.extrabold,
    },
    family: {
      default: 'Nunito Sans',
      readable: 'Atkinson Hyperlegible',
      dyslexia: 'OpenDyslexic',
    },
    roundedHeadingFamily: 'Nunito',
    lineHeight: { default: 1.5, readable: 1.6, dyslexia: 1.7 },
    variantLineHeight: { display: 1.2, title: 1.25, subtitle: 1.3, caption: 1.4 },
    letterSpacing: { default: 0, readable: 0.02, dyslexia: 0.05 },
    wordSpacing: { default: 0, readable: 0, dyslexia: 0.15 },
    maxLineLength: 65,
  },
  shape: {
    area: areaShape,
    focusWidth: primitives.focus.width,
    focusOffset: primitives.focus.offset,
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
