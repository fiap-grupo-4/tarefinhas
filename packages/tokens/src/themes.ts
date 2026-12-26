import { primitives } from './primitives';
import type { Area, ColorTokens, PastelTone, ShadowTokens, ThemeKey } from './types';

const c = primitives.color;

const lightPastels: Record<PastelTone, string> = {
  lavender: c.lavender,
  mint: c.mint,
  peach: c.peach,
  sky: c.sky,
  vanilla: c.vanilla,
  rose: c.rose,
};

const darkPastels: Record<PastelTone, string> = {
  lavender: c.darkLavender,
  mint: c.darkMint,
  peach: c.darkPeach,
  sky: c.darkSky,
  vanilla: c.darkVanilla,
  rose: c.darkRose,
};

function flatPastels(color: string): Record<PastelTone, string> {
  return { lavender: color, mint: color, peach: color, sky: color, vanilla: color, rose: color };
}

const lightFeedback = {
  success: c.success,
  attention: c.attention,
  info: c.info,
  danger: c.danger,
};

const darkFeedback = {
  success: c.darkSuccess,
  attention: c.darkAttention,
  info: c.darkInfo,
  danger: c.darkDanger,
  successSurface: c.darkMint,
  attentionSurface: c.darkVanilla,
  infoSurface: c.darkSky,
};

const lightHelp = { help: c.help, helpBorder: c.points, onHelp: c.ink };
const darkHelp = { help: c.help, helpBorder: c.darkPoints, onHelp: c.ink };

const guardianLight: ColorTokens = {
  surface: {
    page: c.guardianPage,
    card: c.white,
    muted: c.guardianMuted,
    skeleton: c.guardianMuted,
    pastel: lightPastels,
  },
  text: { default: c.ink, muted: c.inkMuted },
  action: {
    primary: c.indigo,
    onPrimary: c.white,
    secondary: c.guardianPage,
    secondaryBorder: c.border,
    round: c.white,
    roundBorder: c.guardianSubtleBorder,
    ...lightHelp,
  },
  border: { default: c.border, subtle: c.guardianSubtleBorder },
  focus: { outline: c.indigo },
  overlay: { scrim: c.scrimLight },
  feedback: {
    ...lightFeedback,
    successSurface: c.successSurface,
    attentionSurface: c.vanilla,
    infoSurface: c.sky,
    notice: c.attention,
    noticeSurface: c.vanilla,
  },
  accent: { points: c.points },
  period: { morning: c.vanilla, afternoon: c.sky, night: c.night },
};

const guardianDark: ColorTokens = {
  surface: {
    page: c.darkPage,
    card: c.darkCard,
    muted: c.darkMuted,
    skeleton: c.darkMuted,
    pastel: darkPastels,
  },
  text: { default: c.darkText, muted: c.darkTextMuted },
  action: {
    primary: c.darkPrimary,
    onPrimary: c.darkPage,
    secondary: c.darkPage,
    secondaryBorder: c.darkBorder,
    round: c.darkCard,
    roundBorder: c.darkSubtleBorder,
    ...darkHelp,
  },
  border: { default: c.darkBorder, subtle: c.darkSubtleBorder },
  focus: { outline: c.darkPrimary },
  overlay: { scrim: c.scrimDark },
  feedback: { ...darkFeedback, notice: c.darkAttention, noticeSurface: c.darkVanilla },
  accent: { points: c.darkPoints },
  period: { morning: c.darkVanilla, afternoon: c.darkSky, night: c.darkLavender },
};

const childLight: ColorTokens = {
  surface: {
    page: c.childPage,
    card: c.white,
    muted: c.lavender,
    skeleton: c.lavender,
    pastel: lightPastels,
  },
  text: { default: c.ink, muted: c.inkMuted },
  action: {
    primary: c.ink,
    onPrimary: c.white,
    secondary: c.white,
    secondaryBorder: c.childFocus,
    round: 'transparent',
    roundBorder: c.ink,
    ...lightHelp,
  },
  border: { default: c.border, subtle: 'transparent' },
  focus: { outline: c.childFocus },
  overlay: { scrim: c.scrimLight },
  feedback: {
    ...lightFeedback,
    successSurface: c.mint,
    attentionSurface: c.vanilla,
    infoSurface: c.sky,
    notice: c.info,
    noticeSurface: c.sky,
  },
  accent: { points: c.childPoints },
  period: { morning: c.vanilla, afternoon: c.sky, night: c.lavender },
};

const childDark: ColorTokens = {
  surface: {
    page: c.darkChildPage,
    card: c.darkChildCard,
    muted: c.darkLavender,
    skeleton: c.darkLavender,
    pastel: darkPastels,
  },
  text: { default: c.darkText, muted: c.darkTextMuted },
  action: {
    primary: c.darkText,
    onPrimary: c.darkChildPage,
    secondary: c.darkChildCard,
    secondaryBorder: c.darkChildFocus,
    round: 'transparent',
    roundBorder: c.darkText,
    ...darkHelp,
  },
  border: { default: c.darkBorder, subtle: 'transparent' },
  focus: { outline: c.darkChildFocus },
  overlay: { scrim: c.scrimDark },
  feedback: { ...darkFeedback, notice: c.darkInfo, noticeSurface: c.darkSky },
  accent: { points: c.darkPoints },
  period: { morning: c.darkVanilla, afternoon: c.darkSky, night: c.darkLavender },
};

const highLight: ColorTokens = {
  surface: {
    page: c.white,
    card: c.white,
    muted: c.white,
    skeleton: c.white,
    pastel: flatPastels(c.white),
  },
  text: { default: c.black, muted: c.black },
  action: {
    primary: c.highLightPrimary,
    onPrimary: c.white,
    secondary: c.white,
    secondaryBorder: c.black,
    round: c.white,
    roundBorder: c.black,
    help: c.white,
    helpBorder: c.black,
    onHelp: c.black,
  },
  border: { default: c.black, subtle: c.black },
  focus: { outline: c.highLightPrimary },
  overlay: { scrim: c.scrimDark },
  feedback: {
    success: c.highLightSuccess,
    attention: c.highLightAttention,
    info: c.highLightInfo,
    danger: c.highLightDanger,
    successSurface: c.white,
    attentionSurface: c.white,
    infoSurface: c.white,
    notice: c.black,
    noticeSurface: c.white,
  },
  accent: { points: c.highLightPrimary },
  period: { morning: c.white, afternoon: c.white, night: c.white },
};

const highDark: ColorTokens = {
  surface: {
    page: c.black,
    card: c.black,
    muted: c.black,
    skeleton: c.black,
    pastel: flatPastels(c.black),
  },
  text: { default: c.white, muted: c.white },
  action: {
    primary: c.highDarkPrimary,
    onPrimary: c.black,
    secondary: c.black,
    secondaryBorder: c.white,
    round: c.black,
    roundBorder: c.white,
    help: c.black,
    helpBorder: c.white,
    onHelp: c.white,
  },
  border: { default: c.white, subtle: c.white },
  focus: { outline: c.highDarkPrimary },
  overlay: { scrim: c.scrimDark },
  feedback: {
    success: c.highDarkSuccess,
    attention: c.highDarkAttention,
    info: c.highDarkInfo,
    danger: c.highDarkDanger,
    successSurface: c.black,
    attentionSurface: c.black,
    infoSurface: c.black,
    notice: c.white,
    noticeSurface: c.black,
  },
  accent: { points: c.highDarkPrimary },
  period: { morning: c.black, afternoon: c.black, night: c.black },
};

export const themes: Record<Area, Record<ThemeKey, ColorTokens>> = {
  guardian: {
    'light-standard': guardianLight,
    'dark-standard': guardianDark,
    'light-high': highLight,
    'dark-high': highDark,
  },
  child: {
    'light-standard': childLight,
    'dark-standard': childDark,
    'light-high': highLight,
    'dark-high': highDark,
  },
};

const lift = { offsetY: 4, blur: 16 };

export const shadows: Record<Area, Record<ThemeKey, ShadowTokens>> = {
  guardian: {
    'light-standard': { card: null, lift: { color: c.ink, opacity: 0.18, ...lift } },
    'dark-standard': { card: null, lift: { color: c.black, opacity: 0.5, ...lift } },
    'light-high': { card: null, lift: null },
    'dark-high': { card: null, lift: null },
  },
  child: {
    'light-standard': {
      card: { color: c.ink, opacity: 0.06, offsetY: 2, blur: 0 },
      lift: { color: c.ink, opacity: 0.18, ...lift },
    },
    'dark-standard': { card: null, lift: { color: c.black, opacity: 0.5, ...lift } },
    'light-high': { card: null, lift: null },
    'dark-high': { card: null, lift: null },
  },
};
