import type { PreferencesRepository, ProfileRef } from '@app/application';
import type { Preferences } from '@app/domain';
import type { DbClient } from '../supabase';

type Row = {
  child_id: string | null;
  guardian_id: string | null;
  theme: string;
  contrast: string;
  font_family: string;
  font_level: number;
  complexity: string;
  reduced_motion: boolean;
  sounds: boolean;
};

function toPreferences(row: Row): Preferences {
  return {
    theme: row.theme as Preferences['theme'],
    contrast: row.contrast as Preferences['contrast'],
    fontFamily: row.font_family as Preferences['fontFamily'],
    fontLevel: row.font_level as Preferences['fontLevel'],
    complexity: row.complexity as Preferences['complexity'],
    reducedMotion: row.reduced_motion,
    sounds: row.sounds,
  };
}

function columnOf(profile: ProfileRef): 'child_id' | 'guardian_id' {
  return profile.profileType === 'CHILD' ? 'child_id' : 'guardian_id';
}

export class SupabasePreferencesRepository implements PreferencesRepository {
  constructor(private readonly supabase: DbClient) {}

  async get(profile: ProfileRef) {
    const { data } = await this.supabase
      .from('preferences')
      .select('*')
      .eq(columnOf(profile), profile.profileId)
      .maybeSingle();
    return data ? toPreferences(data) : undefined;
  }

  async save(profile: ProfileRef, preferences: Preferences) {
    await this.supabase
      .from('preferences')
      .update({
        theme: preferences.theme,
        contrast: preferences.contrast,
        font_family: preferences.fontFamily,
        font_level: preferences.fontLevel,
        complexity: preferences.complexity,
        reduced_motion: preferences.reducedMotion,
        sounds: preferences.sounds,
        updated_at: new Date().toISOString(),
      })
      .eq(columnOf(profile), profile.profileId);
  }
}
