import type { Preferences } from '@app/domain';
import type { ThemePreferences } from '@app/tokens';

/**
 * The part of the guardian's preferences the app paints with. `reducedMotion` is sent only when
 * it is on: an unchosen `false` would hide the system's own reduced-motion setting.
 */
export function visualPreferences(preferences: Preferences): ThemePreferences {
  return {
    theme: preferences.theme,
    contrast: preferences.contrast,
    fontFamily: preferences.fontFamily,
    fontLevel: preferences.fontLevel,
    complexity: preferences.complexity,
    ...(preferences.reducedMotion ? { reducedMotion: true } : {}),
    sounds: preferences.sounds,
  };
}
