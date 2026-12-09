import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemePreferences } from '@app/tokens';

const storageKey = 'tarefinhas-theme';

export interface ThemeStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}

export async function loadThemePreferences(
  storage: ThemeStorage = AsyncStorage,
): Promise<ThemePreferences> {
  try {
    const value = await storage.getItem(storageKey);
    if (!value) return {};
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null ? (parsed as ThemePreferences) : {};
  } catch {
    return {};
  }
}

export async function saveThemePreferences(
  preferences: ThemePreferences,
  storage: ThemeStorage = AsyncStorage,
): Promise<void> {
  try {
    await storage.setItem(storageKey, JSON.stringify(preferences));
  } catch {
    console.warn('Theme preferences could not be saved on this device.');
  }
}
