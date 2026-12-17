import { z } from 'zod';
import { DomainError, fail, ok, type Result } from '../shared';

export const timeOfDaySchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const guardianSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  authUserId: z.uuid(),
  displayName: z.string().trim().min(1).max(60),
  digestTime: timeOfDaySchema.optional(),
});

export type Guardian = z.infer<typeof guardianSchema>;

export function createGuardian(input: unknown): Result<Guardian, DomainError> {
  const parsed = guardianSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_GUARDIAN', 'Guardian data is invalid', parsed.error.issues));
}
