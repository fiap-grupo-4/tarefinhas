import {
  ok,
  resolvePreferences,
  validatePreferences,
  type Preferences,
  type ProfileType,
  type SystemSettings,
} from '@app/domain';
import { fromDomain, type AppResult, type UseCase } from '../shared';

export interface ProfileRef {
  profileId: string;
  profileType: ProfileType;
}

export interface PreferencesRepository {
  get(profile: ProfileRef): Promise<AppResult<Preferences | undefined>>;
  save(profile: ProfileRef, preferences: Preferences): Promise<AppResult<void>>;
}

export interface PreferencesCache {
  read(profile: ProfileRef): Promise<Preferences | undefined>;
  write(profile: ProfileRef, preferences: Preferences): Promise<void>;
  /** Forgets every profile kept on this device: called when the account leaves it. */
  clear(): Promise<void>;
}

// The cache is a convenience: its failures never change the outcome of a read or a save.
async function readCache(cache: PreferencesCache, profile: ProfileRef) {
  try {
    return await cache.read(profile);
  } catch {
    return undefined;
  }
}

async function writeCache(cache: PreferencesCache, profile: ProfileRef, value: Preferences) {
  try {
    await cache.write(profile, value);
  } catch {
    // Best effort.
  }
}

export class GetPreferences implements UseCase<
  { profile: ProfileRef; system?: SystemSettings },
  Preferences
> {
  constructor(
    private readonly deps: { preferences: PreferencesRepository; cache: PreferencesCache },
  ) {}

  async execute(input: { profile: ProfileRef; system?: SystemSettings }) {
    const remote = await this.deps.preferences.get(input.profile);
    let saved = remote.success ? remote.data : undefined;
    if (saved) await writeCache(this.deps.cache, input.profile, saved);
    saved ??= await readCache(this.deps.cache, input.profile);
    // Defaults stand for "nothing saved", which a failed read cannot tell.
    if (!remote.success && !saved) return remote;
    return ok(resolvePreferences(saved, input.system));
  }
}

export class SavePreferences implements UseCase<
  { profile: ProfileRef; preferences: unknown },
  Preferences
> {
  constructor(
    private readonly deps: { preferences: PreferencesRepository; cache: PreferencesCache },
  ) {}

  async execute(input: { profile: ProfileRef; preferences: unknown }) {
    const preferences = fromDomain(validatePreferences(input.preferences));
    if (!preferences.success) return preferences;
    const saved = await this.deps.preferences.save(input.profile, preferences.data);
    if (!saved.success) return saved;
    await writeCache(this.deps.cache, input.profile, preferences.data);
    return preferences;
  }
}
