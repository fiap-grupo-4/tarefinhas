import { primitives } from './primitives';
import type { ColorTokens, ThemeKey } from './types';

const c = primitives.color;

const light: ColorTokens = {
  surface: { page: c.lightPage, card: c.lightCard, muted: c.lightMutedSurface },
  text: { default: c.lightText, muted: c.lightMuted },
  action: { primary: c.lightPrimary, onPrimary: c.white, onDanger: c.white },
  border: { default: c.lightBorder },
  focus: { outline: c.lightPrimary },
  overlay: { scrim: c.lightScrim },
  feedback: {
    success: c.lightSuccess,
    attention: c.lightAttention,
    info: c.lightInfo,
    danger: c.lightDanger,
  },
  accent: { points: c.lightPoints },
  period: { morning: c.lightMorning, afternoon: c.lightAfternoon, night: c.lightNight },
};

const dark: ColorTokens = {
  surface: { page: c.darkPage, card: c.darkCard, muted: c.darkMutedSurface },
  text: { default: c.darkText, muted: c.darkMuted },
  action: { primary: c.darkPrimary, onPrimary: c.darkPage, onDanger: c.darkPage },
  border: { default: c.darkBorder },
  focus: { outline: c.darkPrimary },
  overlay: { scrim: c.darkScrim },
  feedback: {
    success: c.darkSuccess,
    attention: c.darkAttention,
    info: c.darkInfo,
    danger: c.darkDanger,
  },
  accent: { points: c.darkPoints },
  period: { morning: c.darkMorning, afternoon: c.darkAfternoon, night: c.darkNight },
};

const lightHigh: ColorTokens = {
  surface: { page: c.white, card: c.white, muted: c.highLightMutedSurface },
  text: { default: c.black, muted: c.black },
  action: { primary: c.highLightPrimary, onPrimary: c.white, onDanger: c.white },
  border: { default: c.black },
  focus: { outline: c.highLightPrimary },
  overlay: { scrim: c.highLightScrim },
  feedback: {
    success: c.highLightSuccess,
    attention: c.highLightAttention,
    info: c.highLightInfo,
    danger: c.highLightDanger,
  },
  accent: { points: c.highLightPrimary },
  period: { morning: c.white, afternoon: c.white, night: c.white },
};

const darkHigh: ColorTokens = {
  surface: { page: c.black, card: c.black, muted: c.highDarkMutedSurface },
  text: { default: c.white, muted: c.white },
  action: { primary: c.highDarkPrimary, onPrimary: c.black, onDanger: c.black },
  border: { default: c.white },
  focus: { outline: c.highDarkPrimary },
  overlay: { scrim: c.highDarkScrim },
  feedback: {
    success: c.highDarkSuccess,
    attention: c.highDarkAttention,
    info: c.highDarkInfo,
    danger: c.highDarkDanger,
  },
  accent: { points: c.highDarkPrimary },
  period: { morning: c.black, afternoon: c.black, night: c.black },
};

export const themes: Record<ThemeKey, ColorTokens> = {
  'light-standard': light,
  'dark-standard': dark,
  'light-high': lightHigh,
  'dark-high': darkHigh,
};
