import type { PreferencesRepository, ProfileRef } from '@app/application';
import { fail, ok, type Preferences } from '@app/domain';
import { remoteError, writtenResult, type DbClient } from '../supabase';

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
  read_aloud: boolean;
  hide_clock: boolean;
  default_support: string;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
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
    readAloud: row.read_aloud,
    hideClock: row.hide_clock,
    defaultSupport: row.default_support as Preferences['defaultSupport'],
    quietHours:
      row.quiet_hours_start && row.quiet_hours_end
        ? { start: row.quiet_hours_start.slice(0, 5), end: row.quiet_hours_end.slice(0, 5) }
        : null,
  };
}

function columnOf(profile: ProfileRef): 'child_id' | 'guardian_id' {
  return profile.profileType === 'CHILD' ? 'child_id' : 'guardian_id';
}

export class SupabasePreferencesRepository implements PreferencesRepository {
  constructor(private readonly supabase: DbClient) {}

  async get(profile: ProfileRef) {
    const { data, error } = await this.supabase
      .from('preferences')
      .select('*')
      .eq(columnOf(profile), profile.profileId)
      .maybeSingle();
    return error ? fail(remoteError(error)) : ok(data ? toPreferences(data) : undefined);
  }

  async save(profile: ProfileRef, preferences: Preferences) {
    const response = await this.supabase
      .from('preferences')
      .update({
        theme: preferences.theme,
        contrast: preferences.contrast,
        font_family: preferences.fontFamily,
        font_level: preferences.fontLevel,
        complexity: preferences.complexity,
        reduced_motion: preferences.reducedMotion,
        sounds: preferences.sounds,
        read_aloud: preferences.readAloud,
        hide_clock: preferences.hideClock,
        default_support: preferences.defaultSupport,
        quiet_hours_start: preferences.quietHours?.start ?? null,
        quiet_hours_end: preferences.quietHours?.end ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq(columnOf(profile), profile.profileId)
      .select('id');
    return writtenResult(response);
  }
}
