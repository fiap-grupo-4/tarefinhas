import { z } from 'zod';
import { DomainError, fail, ok, type Result } from '../shared';

export const childSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  nickname: z.string().trim().min(1).max(40),
  avatar: z.string().min(1),
  schoolStage: z.string().min(1),
  archived: z.boolean(),
});

export type Child = z.infer<typeof childSchema>;

export const childChangesSchema = childSchema
  .pick({ nickname: true, avatar: true, schoolStage: true })
  .partial();

export type ChildChanges = z.infer<typeof childChangesSchema>;

export function createChild(input: unknown): Result<Child, DomainError> {
  const parsed = childSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_CHILD', 'Child data is invalid', parsed.error.issues));
}

export function updateChild(child: Child, changes: unknown): Result<Child, DomainError> {
  const parsed = childChangesSchema.safeParse(changes);
  if (!parsed.success) {
    return fail(new DomainError('INVALID_CHILD', 'Child data is invalid', parsed.error.issues));
  }
  return createChild({ ...child, ...stripUndefined(parsed.data) });
}

export function archiveChild(child: Child): Child {
  return { ...child, archived: true };
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;
}
