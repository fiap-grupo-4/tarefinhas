import { z } from 'zod';
import { DomainError, fail, ok, type Result } from '../shared';

export const themeModes = ['light', 'dark'] as const;
export const contrasts = ['standard', 'high'] as const;
export const fontFamilies = ['default', 'readable', 'dyslexia'] as const;
export const fontLevels = [1, 2, 3, 4] as const;
export const complexities = ['standard', 'simple'] as const;

export const preferencesSchema = z.object({
  theme: z.enum(themeModes),
  contrast: z.enum(contrasts),
  fontFamily: z.enum(fontFamilies),
  fontLevel: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  complexity: z.enum(complexities),
  reducedMotion: z.boolean(),
  sounds: z.boolean(),
});

export type Preferences = z.infer<typeof preferencesSchema>;

export const profileTypes = ['GUARDIAN', 'CHILD'] as const;
export type ProfileType = (typeof profileTypes)[number];

export interface ProfilePreferences extends Preferences {
  profileId: string;
  profileType: ProfileType;
}

export interface SystemSettings {
  colorScheme?: (typeof themeModes)[number] | undefined;
  reducedMotion?: boolean | undefined;
}

export function defaultPreferences(system: SystemSettings = {}): Preferences {
  return {
    theme: system.colorScheme ?? 'light',
    contrast: 'standard',
    fontFamily: 'default',
    fontLevel: 1,
    complexity: 'standard',
    reducedMotion: system.reducedMotion ?? false,
    sounds: true,
  };
}

export function resolvePreferences(
  saved: Preferences | undefined,
  system: SystemSettings = {},
): Preferences {
  return saved ?? defaultPreferences(system);
}

export function validatePreferences(input: unknown): Result<Preferences, DomainError> {
  const parsed = preferencesSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_PREFERENCES', 'Preferences are invalid', parsed.error.issues));
}
