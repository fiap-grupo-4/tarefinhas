import type {
  Complexity,
  Contrast,
  FontFamily,
  FontLevel,
  ThemeMode,
  ThemePreferences,
} from '@app/tokens';

export const themeCookieName = 'tarefinhas-theme';

function choice<T extends string>(value: unknown, options: readonly T[]): T | undefined {
  return typeof value === 'string' && options.includes(value as T) ? (value as T) : undefined;
}

export function parseThemePreferences(value: string | undefined): ThemePreferences {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value));
    if (typeof parsed !== 'object' || parsed === null) return {};
    const input = parsed as Record<string, unknown>;
    const theme = choice<ThemeMode>(input.theme, ['light', 'dark']);
    const contrast = choice<Contrast>(input.contrast, ['standard', 'high']);
    const fontFamily = choice<FontFamily>(input.fontFamily, ['default', 'readable', 'dyslexia']);
    const complexity = choice<Complexity>(input.complexity, ['standard', 'simple']);
    const fontLevel = [1, 2, 3, 4].includes(Number(input.fontLevel))
      ? (Number(input.fontLevel) as FontLevel)
      : undefined;
    return {
      ...(theme === undefined ? {} : { theme }),
      ...(contrast === undefined ? {} : { contrast }),
      ...(fontFamily === undefined ? {} : { fontFamily }),
      ...(fontLevel === undefined ? {} : { fontLevel }),
      ...(complexity === undefined ? {} : { complexity }),
      ...(typeof input.reducedMotion === 'boolean'
        ? { reducedMotion: input.reducedMotion }
        : {}),
      ...(typeof input.sounds === 'boolean' ? { sounds: input.sounds } : {}),
    };
  } catch {
    return {};
  }
}

export function serializeThemePreferences(preferences: ThemePreferences): string {
  return encodeURIComponent(JSON.stringify(preferences));
}
