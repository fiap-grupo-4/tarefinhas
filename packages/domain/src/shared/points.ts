import { z } from 'zod';
import { DomainError } from './errors';
import { fail, ok, type Result } from './result';

export type Points = number & { readonly __brand: 'Points' };

export const pointsSchema = z
  .number()
  .int()
  .min(0)
  .max(100)
  .transform((value) => value as Points);

export function createPoints(value: number): Result<Points, DomainError> {
  const parsed = pointsSchema.safeParse(value);
  return parsed.success
    ? ok(parsed.data)
    : fail(
        new DomainError(
          'INVALID_POINTS',
          'Points must be an integer from 0 to 100',
          parsed.error.issues,
        ),
      );
}
