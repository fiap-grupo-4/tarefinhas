import { semantic } from './semantic';
import { themes } from './themes';
import type {
  ColorTokens,
  Complexity,
  Contrast,
  FontFamily,
  FontLevel,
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

export interface ResolvedTheme {
  mode: ThemeMode;
  contrast: Contrast;
  fontFamily: FontFamily;
  fontLevel: FontLevel;
  complexity: Complexity;
  reducedMotion: boolean;
  sounds: boolean;
  colors: ColorTokens;
  space: Omit<typeof semantic.space, 'touchMin'> & { touchMin: number };
  typography: typeof semantic.typography & {
    fontScale: number;
    levelScale: number;
    fontSize: Record<keyof typeof semantic.typography.size, number>;
  };
  shape: Omit<typeof semantic.shape, 'borderWidth' | 'shadowCard'> & {
    borderWidth: number;
    shadowCard: string;
  };
  motion: {
    enabled: boolean;
    duration: Record<keyof typeof semantic.motion.duration, number>;
    curve: string;
  };
  attributes: {
    'data-theme': ThemeMode;
    'data-contrast': Contrast;
    'data-font': FontFamily;
    'data-font-level': string;
    'data-complexity': Complexity;
    'data-motion': 'enabled' | 'reduced';
  };
}

const fontLevelScales: Record<FontLevel, number> = { 1: 1, 2: 1.15, 3: 1.3, 4: 1.5 };

export function resolveTheme(
  preferences: ThemePreferences = {},
  system: SystemPreferences = {},
): ResolvedTheme {
  const mode = preferences.theme ?? system.colorScheme ?? 'light';
  const contrast = preferences.contrast ?? 'standard';
  const fontFamily = preferences.fontFamily ?? 'default';
  const fontLevel = preferences.fontLevel ?? 1;
  const complexity = preferences.complexity ?? 'standard';
  const reducedMotion = preferences.reducedMotion ?? system.reducedMotion ?? false;
  const fontScale = (system.fontScale ?? 1) * fontLevelScales[fontLevel];
  const duration = reducedMotion ? { short: 0, medium: 0, celebrate: 0 } : semantic.motion.duration;
  const fontSize = Object.fromEntries(
    Object.entries(semantic.typography.size).map(([key, value]) => [key, value * fontScale]),
  ) as ResolvedTheme['typography']['fontSize'];

  return {
    mode,
    contrast,
    fontFamily,
    fontLevel,
    complexity,
    reducedMotion,
    sounds: preferences.sounds ?? true,
    colors: themes[`${mode}-${contrast}` as ThemeKey],
    space: {
      ...semantic.space,
      touchMin: complexity === 'simple' ? semantic.space.touchChildMin : semantic.space.touchMin,
    },
    typography: {
      ...semantic.typography,
      fontScale,
      levelScale: fontLevelScales[fontLevel],
      fontSize,
    },
    shape: {
      ...semantic.shape,
      borderWidth: contrast === 'high' ? 2 : semantic.shape.borderWidth,
      shadowCard: contrast === 'high' ? 'none' : semantic.shape.shadowCard,
    },
    motion: { enabled: !reducedMotion, duration, curve: semantic.motion.curve },
    attributes: {
      'data-theme': mode,
      'data-contrast': contrast,
      'data-font': fontFamily,
      'data-font-level': String(fontLevel),
      'data-complexity': complexity,
      'data-motion': reducedMotion ? 'reduced' : 'enabled',
    },
  };
}
