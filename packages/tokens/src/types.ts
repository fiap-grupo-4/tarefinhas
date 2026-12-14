export type ThemeMode = 'light' | 'dark';
export type Contrast = 'standard' | 'high';
export type FontFamily = 'default' | 'readable' | 'dyslexia';
export type FontLevel = 1 | 2 | 3 | 4;
export type Complexity = 'standard' | 'simple';

export interface ColorTokens {
  surface: { page: string; card: string; muted: string };
  text: { default: string; muted: string };
  action: { primary: string; onPrimary: string; onDanger: string };
  border: { default: string };
  focus: { outline: string };
  overlay: { scrim: string };
  feedback: { success: string; attention: string; info: string; danger: string };
  accent: { points: string };
  period: { morning: string; afternoon: string; night: string };
}

export type ThemeKey = `${ThemeMode}-${Contrast}`;
