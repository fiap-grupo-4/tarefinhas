import { describe, expect, it } from 'vitest';
import { approveActionOf, returnActionOf } from './use-queue';

describe('queue actions', () => {
  it('gives a resubmitted task a new return action, so it gets a new key', () => {
    const first = returnActionOf({
      occurrenceId: 'o1',
      submittedAt: '2030-01-06T10:00:00Z',
      message: 'Tente de novo',
    });
    const again = returnActionOf({
      occurrenceId: 'o1',
      submittedAt: '2030-01-06T15:00:00Z',
      message: 'Tente de novo',
    });
    expect(again).not.toBe(first);
  });

  it('reads the same batch in any order as one approval action', () => {
    const a = { occurrenceId: 'o1', submittedAt: 'x' };
    const b = { occurrenceId: 'o2', submittedAt: 'y' };
    expect(approveActionOf([a, b])).toBe(approveActionOf([b, a]));
  });
});
