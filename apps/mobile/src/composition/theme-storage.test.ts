import { describe, expect, it, jest } from '@jest/globals';
import { loadThemePreferences, saveThemePreferences, type ThemeStorage } from './theme-storage';

function createStorage(initial: string | null = null) {
  let value = initial;
  const storage: ThemeStorage = {
    getItem: jest.fn(async (_key: string): Promise<string | null> => value),
    setItem: jest.fn(async (_key: string, next: string): Promise<void> => {
      value = next;
    }),
  };
  return { storage, read: () => value };
}

describe('theme storage', () => {
  it('loads saved preferences', async () => {
    const { storage } = createStorage(JSON.stringify({ theme: 'dark', fontLevel: 4 }));
    await expect(loadThemePreferences(storage)).resolves.toEqual({ theme: 'dark', fontLevel: 4 });
  });

  it('returns defaults for missing or malformed data', async () => {
    await expect(loadThemePreferences(createStorage().storage)).resolves.toEqual({});
    await expect(loadThemePreferences(createStorage('not-json').storage)).resolves.toEqual({});
    await expect(loadThemePreferences(createStorage('null').storage)).resolves.toEqual({});
  });

  it('persists preference changes', async () => {
    const { storage, read } = createStorage();
    await saveThemePreferences({ contrast: 'high', reducedMotion: true }, storage);
    expect(storage.setItem).toHaveBeenCalled();
    expect(JSON.parse(read() ?? '{}')).toEqual({ contrast: 'high', reducedMotion: true });
  });

  it('does not throw when storage is unavailable', async () => {
    const storage: ThemeStorage = {
      getItem: async () => null,
      setItem: async () => {
        throw new Error('unavailable');
      },
    };
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await expect(saveThemePreferences({ theme: 'dark' }, storage)).resolves.toBeUndefined();
    warn.mockRestore();
  });
});
