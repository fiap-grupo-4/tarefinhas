import { z } from 'zod';
import { addDays, DomainError, fail, ok, type IsoDate, type Result } from '../shared';

export const schoolEventTypes = ['EXAM', 'ASSIGNMENT', 'EVENT'] as const;
export type SchoolEventType = (typeof schoolEventTypes)[number];

export const schoolEventSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  childId: z.uuid(),
  type: z.enum(schoolEventTypes),
  title: z.string().trim().min(1).max(80),
  day: z.iso.date(),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
});

export type SchoolEvent = z.infer<typeof schoolEventSchema>;

export const schoolEventChangesSchema = schoolEventSchema
  .pick({ type: true, title: true, day: true, startTime: true, childId: true })
  .partial();

export function createSchoolEvent(input: unknown): Result<SchoolEvent, DomainError> {
  const parsed = schoolEventSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(
        new DomainError(
          'INVALID_SCHOOL_EVENT',
          'School event data is invalid',
          parsed.error.issues,
        ),
      );
}

export function updateSchoolEvent(
  event: SchoolEvent,
  changes: unknown,
): Result<SchoolEvent, DomainError> {
  const parsed = schoolEventChangesSchema.safeParse(changes);
  if (!parsed.success) {
    return fail(
      new DomainError('INVALID_SCHOOL_EVENT', 'School event data is invalid', parsed.error.issues),
    );
  }
  return createSchoolEvent({ ...event, ...parsed.data });
}

export function canGeneratePreparationTasks(event: Pick<SchoolEvent, 'type'>): boolean {
  return event.type === 'EXAM' || event.type === 'ASSIGNMENT';
}

export function upcomingSchoolEvents<T extends Pick<SchoolEvent, 'day'>>(
  events: readonly T[],
  today: IsoDate,
  days: number,
): T[] {
  const last = addDays(today, days);
  return events.filter((event) => event.day >= today && event.day <= last);
}
