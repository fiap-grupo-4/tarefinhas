import { fail, ok } from '@app/domain';
import { describe, expect, it } from 'vitest';
import { appError } from '../shared';
import { createUseCases, createSampleFamily } from '../testing';

import { GetPreferences, type PreferencesCache, type PreferencesRepository } from './index';

const newerFields = {
  readAloud: false,
  hideClock: false,
  defaultSupport: 'FULL' as const,
  quietHours: null,
};
const clock = { now: () => new Date('2030-01-05T09:00:00') };

const profile = { profileId: 'child-1', profileType: 'CHILD' as const };

describe('GetPreferences', () => {
  it('returns defaults following the system settings', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const result = await useCases.settings.getPreferences.execute({
      profile,
      system: { colorScheme: 'dark' },
    });
    expect(result.success && result.data.theme).toBe('dark');
    expect(result.success && result.data.fontLevel).toBe(1);
  });

  it('falls back to the cache when the repository is unavailable', async () => {
    const preferencesRepository: PreferencesRepository = {
      get: async () => fail(appError('REMOTE_ERROR', 'offline')),
      save: async () => ok(undefined),
    };
    const cached = {
      theme: 'dark' as const,
      contrast: 'high' as const,
      fontFamily: 'dyslexia' as const,
      fontLevel: 3 as const,
      complexity: 'simple' as const,
      reducedMotion: true,
      sounds: false,
      ...newerFields,
    };
    const cache: PreferencesCache = {
      read: () => Promise.resolve(cached),
      write: () => Promise.resolve(),
    };
    const useCase = new GetPreferences({ preferences: preferencesRepository, cache });
    const result = await useCase.execute({ profile });
    expect(result.success && result.data).toEqual(cached);

    const emptyCache: PreferencesCache = {
      read: () => Promise.resolve(undefined),
      write: () => Promise.resolve(),
    };
    const fallback = new GetPreferences({ preferences: preferencesRepository, cache: emptyCache });
    const defaults = await fallback.execute({ profile });
    expect(defaults.success && defaults.data.theme).toBe('light');
  });
});

describe('SavePreferences', () => {
  it('rejects values outside the catalog and persists valid ones', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const invalid = await useCases.settings.savePreferences.execute({
      profile,
      preferences: { theme: 'rainbow' },
    });
    expect(invalid.success ? undefined : invalid.error.code).toBe('INVALID_PREFERENCES');

    const preferences = {
      theme: 'dark' as const,
      contrast: 'standard' as const,
      fontFamily: 'readable' as const,
      fontLevel: 2 as const,
      complexity: 'simple' as const,
      reducedMotion: false,
      sounds: true,
    };
    const saved = await useCases.settings.savePreferences.execute({ profile, preferences });
    expect(saved.success).toBe(true);
    const loaded = await useCases.settings.getPreferences.execute({ profile });
    expect(loaded.success && loaded.data).toEqual({ ...preferences, ...newerFields });
  });
});
