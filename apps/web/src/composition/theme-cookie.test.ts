import { describe, expect, it } from 'vitest';
import { parseThemePreferences, serializeThemePreferences } from './theme-cookie';

describe('theme cookie', () => {
  it('round-trips accessibility preferences', () => {
    const preferences = {
      theme: 'dark' as const,
      contrast: 'high' as const,
      fontFamily: 'dyslexia' as const,
      fontLevel: 4 as const,
      complexity: 'simple' as const,
      reducedMotion: true,
      sounds: false,
    };
    expect(parseThemePreferences(serializeThemePreferences(preferences))).toEqual(preferences);
  });

  it('discards malformed and unsupported values', () => {
    expect(parseThemePreferences('not-json')).toEqual({});
    expect(
      parseThemePreferences(serializeThemePreferences({ theme: 'dark' })).theme,
    ).toBe('dark');
    expect(parseThemePreferences('%7B%22theme%22%3A%22blue%22%7D')).toEqual({});
  });
});
