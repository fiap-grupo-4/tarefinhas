export type ThemeMode = 'light' | 'dark';
export type Contrast = 'standard' | 'high';
export type FontFamily = 'default' | 'readable' | 'dyslexia';
export type FontLevel = 1 | 2 | 3 | 4;
export type Complexity = 'standard' | 'simple';
export type Area = 'guardian' | 'child';

export type PastelTone = 'lavender' | 'mint' | 'peach' | 'sky' | 'vanilla' | 'rose';

export interface ColorTokens {
  surface: {
    page: string;
    card: string;
    muted: string;
    skeleton: string;
    pastel: Record<PastelTone, string>;
  };
  text: { default: string; muted: string };
  action: {
    primary: string;
    onPrimary: string;
    secondary: string;
    secondaryBorder: string;
    round: string;
    roundBorder: string;
    help: string;
    helpBorder: string;
    onHelp: string;
  };
  border: { default: string; subtle: string };
  focus: { outline: string };
  overlay: { scrim: string };
  feedback: {
    success: string;
    attention: string;
    info: string;
    danger: string;
    successSurface: string;
    attentionSurface: string;
    infoSurface: string;
    notice: string;
    noticeSurface: string;
  };
  accent: { points: string };
  period: { morning: string; afternoon: string; night: string };
}

export type ThemeKey = `${ThemeMode}-${Contrast}`;

export interface ShadowSpec {
  color: string;
  opacity: number;
  offsetY: number;
  blur: number;
}

export interface ShadowTokens {
  card: ShadowSpec | null;
  lift: ShadowSpec | null;
}
