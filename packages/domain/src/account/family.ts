import { z } from 'zod';
import { DomainError, fail, ok, type Result } from '../shared';

export const defaultFamilyTimezone = 'America/Sao_Paulo';

export const familySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  timezone: z.string().min(1).default(defaultFamilyTimezone),
  guardianPinHash: z.string().min(1).optional(),
});

export type Family = z.infer<typeof familySchema>;

export function createFamily(input: unknown): Result<Family, DomainError> {
  const parsed = familySchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_FAMILY', 'Family data is invalid', parsed.error.issues));
}
