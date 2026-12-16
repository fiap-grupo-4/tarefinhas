import { z } from 'zod';
import { DomainError } from './errors';
import { fail, ok, type Result } from './result';

export const recurrenceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ONCE'), date: z.iso.date() }),
  z.object({ type: z.literal('DAILY') }),
  z.object({
    type: z.literal('WEEKDAYS'),
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1)
      .refine((days) => new Set(days).size === days.length, 'Weekdays must be unique'),
  }),
  z.object({ type: z.literal('WEEKLY'), weekday: z.number().int().min(0).max(6) }),
]);

export type Recurrence = z.infer<typeof recurrenceSchema>;

export function createRecurrence(input: unknown): Result<Recurrence, DomainError> {
  const parsed = recurrenceSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(
        new DomainError('INVALID_RECURRENCE', 'Recurrence is not supported', parsed.error.issues),
      );
}
