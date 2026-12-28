import type { Preferences } from '@app/domain';
import type { ThemePreferences } from '@app/tokens';

/** The part of the guardian's preferences the app paints with; the rest is read by the screens. */
export function visualPreferences(preferences: Preferences): ThemePreferences {
  return {
    theme: preferences.theme,
    contrast: preferences.contrast,
    fontFamily: preferences.fontFamily,
    fontLevel: preferences.fontLevel,
    complexity: preferences.complexity,
    reducedMotion: preferences.reducedMotion,
    sounds: preferences.sounds,
  };
}
