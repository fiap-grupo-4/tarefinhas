import { describe, expect, it } from 'vitest';
import { defaultPreferences, resolvePreferences, validatePreferences } from '.';

describe('Preferences (RN-52 to RN-54)', () => {
  it('follows the system theme and motion on first use', () => {
    expect(defaultPreferences({ colorScheme: 'dark', reducedMotion: true })).toEqual({
      theme: 'dark',
      contrast: 'standard',
      fontFamily: 'default',
      fontLevel: 1,
      complexity: 'standard',
      reducedMotion: true,
      sounds: true,
    });
    expect(defaultPreferences()).toMatchObject({ theme: 'light', reducedMotion: false });
  });

  it('prefers saved values afterwards', () => {
    const saved = { ...defaultPreferences(), theme: 'light' as const };
    expect(resolvePreferences(saved, { colorScheme: 'dark' }).theme).toBe('light');
    expect(resolvePreferences(undefined, { colorScheme: 'dark' }).theme).toBe('dark');
  });

  it('rejects values outside the catalog', () => {
    expect(validatePreferences(defaultPreferences()).success).toBe(true);
    expect(validatePreferences({ ...defaultPreferences(), fontLevel: 5 })).toMatchObject({
      success: false,
      error: { code: 'INVALID_PREFERENCES' },
    });
  });
});
