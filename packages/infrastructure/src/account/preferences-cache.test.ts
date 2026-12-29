import { describe, expect, it } from 'vitest';
import { createMemoryStorage, LocalPreferencesCache } from './device-stores';

const profile = { profileId: 'child-1', profileType: 'CHILD' as const };
const key = 'tarefinhas.preferences.CHILD.child-1';

const legacy = {
  theme: 'dark',
  contrast: 'high',
  fontFamily: 'readable',
  fontLevel: 3,
  complexity: 'simple',
  reducedMotion: true,
  sounds: false,
};

describe('LocalPreferencesCache', () => {
  it('reads entries cached before the newer fields existed', async () => {
    const storage = createMemoryStorage();
    await storage.setItem(key, JSON.stringify(legacy));
    expect(await new LocalPreferencesCache(storage).read(profile)).toEqual({
      ...legacy,
      readAloud: false,
      hideClock: false,
      defaultSupport: 'FULL',
      quietHours: null,
    });
  });

  it('ignores corrupted entries', async () => {
    const storage = createMemoryStorage();
    const cache = new LocalPreferencesCache(storage);
    for (const raw of ['not json', '{"theme":"neon"}', 'null']) {
      await storage.setItem(key, raw);
      expect(await cache.read(profile)).toBeUndefined();
    }
  });

  it('clear removes every entry this device kept, and nothing else', async () => {
    const storage = createMemoryStorage();
    const cache = new LocalPreferencesCache(storage);
    const other = { profileId: 'guardian-1', profileType: 'GUARDIAN' as const };
    await cache.write(profile, {
      ...legacy,
      readAloud: false,
      hideClock: false,
      defaultSupport: 'FULL',
      quietHours: null,
    } as never);
    await cache.write(other, {
      ...legacy,
      readAloud: false,
      hideClock: false,
      defaultSupport: 'FULL',
      quietHours: null,
    } as never);
    await storage.setItem('unrelated', 'kept');
    await cache.clear();
    expect(await cache.read(profile)).toBeUndefined();
    expect(await cache.read(other)).toBeUndefined();
    expect(await storage.getItem('unrelated')).toBe('kept');
  });
});
