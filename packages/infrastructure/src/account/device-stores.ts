import type {
  ActiveChildStore,
  PreferencesCache,
  ProfileRef,
  RecoverySessionStore,
} from '@app/application';
import { preferencesSchema, type Preferences } from '@app/domain';

export interface KeyValueStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}

export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

const ACTIVE_CHILDREN_KEY = 'tarefinhas.activeChildren';
const RECOVERY_USER_KEY = 'tarefinhas.recoveryUserId';
const PREFERENCES_PREFIX = 'tarefinhas.preferences.';
const PREFERENCES_KEYS_KEY = 'tarefinhas.preferences-keys';

export class LocalActiveChildStore implements ActiveChildStore {
  constructor(private readonly storage: KeyValueStorage) {}

  // Rejects on an unreadable entry: child mode must not switch off because of it.
  async all(): Promise<Record<string, string>> {
    const raw = await this.storage.getItem(ACTIVE_CHILDREN_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed) ||
      !Object.values(parsed).every((value) => typeof value === 'string')
    ) {
      throw new Error('Unreadable child mode entry');
    }
    return parsed as Record<string, string>;
  }

  async set(familyId: string, childId: string | undefined) {
    const { [familyId]: _previous, ...others } = await this.all();
    const next = childId === undefined ? others : { ...others, [familyId]: childId };
    if (Object.keys(next).length === 0) await this.storage.removeItem(ACTIVE_CHILDREN_KEY);
    else await this.storage.setItem(ACTIVE_CHILDREN_KEY, JSON.stringify(next));
  }
}

export class LocalRecoverySessionStore implements RecoverySessionStore {
  constructor(private readonly storage: KeyValueStorage) {}

  async get() {
    return (await this.storage.getItem(RECOVERY_USER_KEY)) ?? undefined;
  }

  async set(userId: string | undefined) {
    if (userId === undefined) await this.storage.removeItem(RECOVERY_USER_KEY);
    else await this.storage.setItem(RECOVERY_USER_KEY, userId);
  }
}

export class LocalPreferencesCache implements PreferencesCache {
  constructor(private readonly storage: KeyValueStorage) {}

  private key(profile: ProfileRef) {
    return `${PREFERENCES_PREFIX}${profile.profileType}.${profile.profileId}`;
  }

  async read(profile: ProfileRef) {
    const raw = await this.storage.getItem(this.key(profile));
    if (!raw) return undefined;
    try {
      // Parsing fills the fields that older entries do not have.
      return preferencesSchema.safeParse(JSON.parse(raw)).data;
    } catch {
      return undefined;
    }
  }

  async write(profile: ProfileRef, preferences: Preferences) {
    const key = this.key(profile);
    await this.storage.setItem(key, JSON.stringify(preferences));
    const keys = await this.indexedKeys();
    if (!keys.includes(key))
      await this.storage.setItem(PREFERENCES_KEYS_KEY, JSON.stringify([...keys, key]));
  }

  /** Storage cannot list its keys, so the entries written here are listed under one key of their own. */
  async clear() {
    for (const key of await this.indexedKeys()) await this.storage.removeItem(key);
    await this.storage.removeItem(PREFERENCES_KEYS_KEY);
  }

  private async indexedKeys(): Promise<string[]> {
    const raw = await this.storage.getItem(PREFERENCES_KEYS_KEY);
    if (!raw) return [];
    try {
      const keys: unknown = JSON.parse(raw);
      return Array.isArray(keys)
        ? keys.filter((key): key is string => typeof key === 'string')
        : [];
    } catch {
      return [];
    }
  }
}

export function createRuntimeDependencies() {
  const uuid = () =>
    (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID?.() ??
    'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () =>
      Math.floor(Math.random() * 16).toString(16),
    );
  return {
    ids: { next: uuid },
    idempotencyKeys: { create: () => `idem-${uuid()}` },
    clock: { now: () => new Date() },
  };
}
