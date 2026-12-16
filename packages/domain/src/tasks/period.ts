import { DomainError } from './errors';
import { fail, ok, type Result } from './result';

export const periods = ['MORNING', 'AFTERNOON', 'NIGHT'] as const;
export type Period = (typeof periods)[number];

export function periodForTime(time: string): Result<Period, DomainError> {
  const match = /^(?<hours>\d{2}):(?<minutes>\d{2})$/.exec(time);
  const hours = Number(match?.groups?.hours);
  const minutes = Number(match?.groups?.minutes);
  if (!match || hours > 23 || minutes > 59) {
    return fail(new DomainError('INVALID_PERIOD', 'Time must use a valid HH:mm value'));
  }
  if (hours < 12) return ok('MORNING');
  if (hours < 18) return ok('AFTERNOON');
  return ok('NIGHT');
}
