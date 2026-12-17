import { describe, expect, it } from 'vitest';
import { closeOccurrenceForDay, creditsPoints, transitionOccurrence } from './occurrence-state';
import type { OccurrenceStatus } from './occurrence';
import type { ConfirmationLevel } from './task';

describe('occurrence state machine', () => {
  it.each([
    ['PENDING', 'START', 'IN_PROGRESS'],
    ['RETURNED', 'START', 'IN_PROGRESS'],
    ['SUBMITTED', 'APPROVE', 'APPROVED'],
    ['SUBMITTED', 'RETURN', 'RETURNED'],
    ['PENDING', 'CLOSE_DAY', 'NOT_DONE'],
    ['IN_PROGRESS', 'CLOSE_DAY', 'NOT_DONE'],
    ['RETURNED', 'CLOSE_DAY', 'NOT_DONE'],
  ] as const)('allows %s with %s to become %s', (status, event, expected) => {
    expect(transitionOccurrence(status, 'GUARDIAN', event)).toEqual({
      success: true,
      data: expected,
    });
  });

  it.each([
    ['TRUST', 'APPROVED'],
    ['GUARDIAN', 'SUBMITTED'],
    ['EVIDENCE', 'SUBMITTED'],
  ] as const)('submits an in-progress occurrence at %s level', (level, expected) => {
    expect(transitionOccurrence('IN_PROGRESS', level, 'SUBMIT')).toEqual({
      success: true,
      data: expected,
    });
  });

  it.each([
    ['PENDING', 'APPROVE'],
    ['PENDING', 'SUBMIT'],
    ['SUBMITTED', 'START'],
    ['SUBMITTED', 'SUBMIT'],
    ['APPROVED', 'RETURN'],
    ['APPROVED', 'APPROVE'],
    ['NOT_DONE', 'START'],
  ] as const)('rejects %s with %s', (status, event) => {
    expect(transitionOccurrence(status, 'GUARDIAN', event)).toMatchObject({
      success: false,
      error: { code: 'INVALID_TRANSITION' },
    });
  });

  it.each([
    ['PENDING', 'NOT_DONE'],
    ['IN_PROGRESS', 'NOT_DONE'],
    ['RETURNED', 'NOT_DONE'],
    ['SUBMITTED', 'SUBMITTED'],
    ['APPROVED', 'APPROVED'],
    ['NOT_DONE', 'NOT_DONE'],
  ] as const)('closes the day for %s as %s', (status, expected) => {
    expect(closeOccurrenceForDay(status)).toBe(expected);
  });

  it('credits points only on the first entry into approved', () => {
    expect(creditsPoints('SUBMITTED', 'APPROVED')).toBe(true);
    expect(creditsPoints('IN_PROGRESS', 'APPROVED')).toBe(true);
    expect(creditsPoints('APPROVED', 'APPROVED')).toBe(false);
    expect(creditsPoints('SUBMITTED', 'RETURNED')).toBe(false);
    expect(creditsPoints('PENDING', 'NOT_DONE')).toBe(false);
  });
});

describe('state coverage', () => {
  it('keeps submitted occurrences in the confirmation queue after day close', () => {
    const status: OccurrenceStatus = 'SUBMITTED';
    const level: ConfirmationLevel = 'EVIDENCE';
    expect(closeOccurrenceForDay(status)).toBe('SUBMITTED');
    expect(transitionOccurrence(status, level, 'APPROVE')).toEqual({
      success: true,
      data: 'APPROVED',
    });
  });
});
