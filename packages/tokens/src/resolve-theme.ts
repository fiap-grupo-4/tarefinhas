import { semantic } from './semantic';
import { shadows, themes } from './themes';
import type {
  Area,
  ColorTokens,
  Complexity,
  Contrast,
  FontFamily,
  FontLevel,
  ShadowSpec,
  ShadowTokens,
  ThemeKey,
  ThemeMode,
} from './types';

export interface ThemePreferences {
  theme?: ThemeMode;
  contrast?: Contrast;
  fontFamily?: FontFamily;
  fontLevel?: FontLevel;
  complexity?: Complexity;
  reducedMotion?: boolean;
  sounds?: boolean;
}

export interface SystemPreferences {
  colorScheme?: ThemeMode;
  reducedMotion?: boolean;
  fontScale?: number;
}

export type FontSizeToken = keyof typeof semantic.typography.size.guardian;
export type MotionDurationToken = keyof typeof semantic.motion.duration;
export type RadiusToken = keyof typeof semantic.shape.area.guardian.radius;

export interface ResolvedTheme {
  area: Area;
  mode: ThemeMode;
  contrast: Contrast;
  fontFamily: FontFamily;
  fontLevel: FontLevel;
  complexity: Complexity;
  reducedMotion: boolean;
  sounds: boolean;
  colors: ColorTokens;
  space: typeof semantic.space & { touchMin: number };
  typography: Omit<typeof semantic.typography, 'size' | 'actionWeight'> & {
    size: Record<FontSizeToken, number>;
    actionWeight: number;
    fontScale: number;
    levelScale: number;
    fontSize: Record<FontSizeToken, number>;
    roundedHeadings: boolean;
  };
  shape: {
    radius: Record<RadiusToken, number>;
    borderWidth: number;
    focusWidth: number;
    focusOffset: number;
    shadow: ShadowTokens;
  };
  motion: {
    enabled: boolean;
    duration: Record<MotionDurationToken, number>;
    curve: string;
  };
  attributes: {
    'data-area': Area;
    'data-theme': ThemeMode;
    'data-contrast': Contrast;
    'data-font': FontFamily;
    'data-font-level': string;
    'data-complexity': Complexity;
    'data-motion': 'enabled' | 'reduced';
  };
}

export const fontLevelScales: Record<FontLevel, number> = { 1: 1, 2: 1.15, 3: 1.3, 4: 1.5 };

const instantMotion: Record<MotionDurationToken, number> = {
  short: 0,
  medium: 0,
  celebrate: 0,
  shimmer: 0,
  spin: 0,
};

export function shadowToCss(shadow: ShadowSpec | null): string {
  if (!shadow) return 'none';
  const hex = shadow.color.replace('#', '');
  const [red, green, blue] = [0, 2, 4].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `0 ${shadow.offsetY}px ${shadow.blur}px rgb(${red} ${green} ${blue} / ${Math.round(shadow.opacity * 100)}%)`;
}

export function resolveTheme(
  preferences: ThemePreferences = {},
  system: SystemPreferences = {},
  area: Area = 'guardian',
): ResolvedTheme {
  const mode = preferences.theme ?? system.colorScheme ?? 'light';
  const contrast = preferences.contrast ?? 'standard';
  const fontFamily = preferences.fontFamily ?? 'default';
  const fontLevel = preferences.fontLevel ?? 1;
  const complexity = preferences.complexity ?? 'standard';
  const reducedMotion = preferences.reducedMotion ?? system.reducedMotion ?? false;
  const fontScale = (system.fontScale ?? 1) * fontLevelScales[fontLevel];
  const key: ThemeKey = `${mode}-${contrast}`;
  const areaShape = semantic.shape.area[area];
  const size = semantic.typography.size[area];
  const fontSize = Object.fromEntries(
    Object.entries(size).map(([token, value]) => [token, value * fontScale]),
  ) as Record<FontSizeToken, number>;

  return {
    area,
    mode,
    contrast,
    fontFamily,
    fontLevel,
    complexity,
    reducedMotion,
    sounds: preferences.sounds ?? true,
    colors: themes[area][key],
    space: { ...semantic.space, touchMin: semantic.touch[area] },
    typography: {
      ...semantic.typography,
      size,
      actionWeight: semantic.typography.actionWeight[area],
      fontScale,
      levelScale: fontLevelScales[fontLevel],
      fontSize,
      roundedHeadings: area === 'child' && fontFamily === 'default',
    },
    shape: {
      radius: areaShape.radius,
      borderWidth: contrast === 'high' ? areaShape.borderWidthHigh : areaShape.borderWidth,
      focusWidth: semantic.shape.focusWidth,
      focusOffset: semantic.shape.focusOffset,
      shadow: shadows[area][key],
    },
    motion: {
      enabled: !reducedMotion,
      duration: reducedMotion ? instantMotion : semantic.motion.duration,
      curve: semantic.motion.curve,
    },
    attributes: {
      'data-area': area,
      'data-theme': mode,
      'data-contrast': contrast,
      'data-font': fontFamily,
      'data-font-level': String(fontLevel),
      'data-complexity': complexity,
      'data-motion': reducedMotion ? 'reduced' : 'enabled',
    },
  };
}
