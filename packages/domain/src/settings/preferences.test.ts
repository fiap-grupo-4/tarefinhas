import { describe, expect, it } from 'vitest';
import { defaultPreferences, resolvePreferences, validatePreferences, type Preferences } from '.';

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
      readAloud: false,
      hideClock: false,
      defaultSupport: 'FULL',
      quietHours: null,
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

  const legacy = {
    theme: 'dark',
    contrast: 'standard',
    fontFamily: 'default',
    fontLevel: 2,
    complexity: 'standard',
    reducedMotion: false,
    sounds: false,
  };
  const added = { readAloud: false, hideClock: false, defaultSupport: 'FULL', quietHours: null };

  it('fills the newer fields of preferences saved before they existed', () => {
    expect(validatePreferences(legacy)).toEqual({ success: true, data: { ...legacy, ...added } });
    expect(resolvePreferences(legacy as unknown as Preferences)).toEqual({ ...legacy, ...added });
  });

  it('accepts quiet hours, including a window that crosses midnight', () => {
    const quietHours = { start: '21:30', end: '07:00' };
    expect(validatePreferences({ ...legacy, quietHours })).toMatchObject({
      success: true,
      data: { quietHours },
    });
  });

  it('rejects malformed or empty quiet hours and unknown support levels', () => {
    for (const quietHours of [
      { start: '24:00', end: '07:00' },
      { start: '21:00' },
      { start: '7:00', end: '08:00' },
      { start: '08:00', end: '08:00' },
    ]) {
      expect(validatePreferences({ ...legacy, quietHours }).success).toBe(false);
    }
    expect(validatePreferences({ ...legacy, defaultSupport: 'NONE' }).success).toBe(false);
  });
});
