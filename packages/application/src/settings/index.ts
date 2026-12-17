import {
  ok,
  resolvePreferences,
  validatePreferences,
  type Preferences,
  type ProfileType,
  type SystemSettings,
} from '@app/domain';
import { fromDomain, type UseCase } from '../shared';

export interface ProfileRef {
  profileId: string;
  profileType: ProfileType;
}

export interface PreferencesRepository {
  get(profile: ProfileRef): Promise<Preferences | undefined>;
  save(profile: ProfileRef, preferences: Preferences): Promise<void>;
}

export interface PreferencesCache {
  read(profile: ProfileRef): Promise<Preferences | undefined>;
  write(profile: ProfileRef, preferences: Preferences): Promise<void>;
}

export class GetPreferences implements UseCase<
  { profile: ProfileRef; system?: SystemSettings },
  Preferences
> {
  constructor(
    private readonly deps: { preferences: PreferencesRepository; cache: PreferencesCache },
  ) {}

  async execute(input: { profile: ProfileRef; system?: SystemSettings }) {
    let saved: Preferences | undefined;
    try {
      saved = await this.deps.preferences.get(input.profile);
      if (saved) await this.deps.cache.write(input.profile, saved);
    } catch {
      saved = undefined;
    }
    saved ??= await this.deps.cache.read(input.profile);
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
    await this.deps.preferences.save(input.profile, preferences.data);
    await this.deps.cache.write(input.profile, preferences.data);
    return preferences;
  }
}
