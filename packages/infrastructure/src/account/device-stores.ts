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

const ACTIVE_CHILD_KEY = 'tarefinhas.activeChildId';
const RECOVERY_USER_KEY = 'tarefinhas.recoveryUserId';
const PREFERENCES_PREFIX = 'tarefinhas.preferences.';

export class LocalActiveChildStore implements ActiveChildStore {
  constructor(private readonly storage: KeyValueStorage) {}

  get() {
    return Promise.resolve(this.storage.getItem(ACTIVE_CHILD_KEY)).then(
      (value) => value ?? undefined,
    );
  }

  async set(childId: string | undefined) {
    if (childId === undefined) await this.storage.removeItem(ACTIVE_CHILD_KEY);
    else await this.storage.setItem(ACTIVE_CHILD_KEY, childId);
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
    await this.storage.setItem(this.key(profile), JSON.stringify(preferences));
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
