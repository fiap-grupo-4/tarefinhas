import { describe, expect, it } from 'vitest';
import { occurrenceStatuses, transitionOccurrence, type OccurrenceEvent } from '../tasks';
import {
  balanceOf,
  createRedemptionDebit,
  createRedemptionRefund,
  evaluateAchievements,
  experienceFor,
  pointsEffectOfTransition,
  skillProgressFor,
} from '.';

const events: OccurrenceEvent[] = ['START', 'SUBMIT', 'APPROVE', 'RETURN', 'CLOSE_DAY'];

describe('Points policy (RN-32, RN-33)', () => {
  it('never debits points on any occurrence transition', () => {
    for (const from of occurrenceStatuses) {
      for (const level of ['TRUST', 'GUARDIAN', 'EVIDENCE'] as const) {
        for (const event of events) {
          const result = transitionOccurrence(from, level, event);
          if (!result.success) continue;
          const entry = pointsEffectOfTransition({
            childId: 'c',
            occurrenceId: 'o',
            from,
            to: result.data,
            pointsSnapshot: 10,
          });
          expect(entry === null || entry.amount >= 0).toBe(true);
          if (result.data !== 'APPROVED') expect(entry).toBeNull();
        }
      }
    }
  });

  it('credits the snapshot once on approval', () => {
    expect(
      pointsEffectOfTransition({
        childId: 'c',
        occurrenceId: 'o',
        from: 'SUBMITTED',
        to: 'APPROVED',
        pointsSnapshot: 10,
      }),
    ).toEqual({ childId: 'c', amount: 10, reason: 'CREDIT_APPROVAL', referenceId: 'o' });
    expect(
      pointsEffectOfTransition({
        childId: 'c',
        occurrenceId: 'o',
        from: 'APPROVED',
        to: 'APPROVED',
        pointsSnapshot: 10,
      }),
    ).toBeNull();
  });

  it('sums the ledger and never lets the balance become negative', () => {
    expect(balanceOf([{ amount: 10 }, { amount: 5 }, { amount: -8 }])).toBe(7);
    expect(
      createRedemptionDebit({ childId: 'c', redemptionId: 'r', cost: 10, balance: 7 }),
    ).toMatchObject({
      success: false,
      error: { code: 'INSUFFICIENT_BALANCE', details: { missing: 3 } },
    });
    expect(
      createRedemptionDebit({ childId: 'c', redemptionId: 'r', cost: 7, balance: 7 }),
    ).toMatchObject({
      success: true,
      data: { amount: -7, reason: 'DEBIT_REDEMPTION' },
    });
    expect(
      createRedemptionDebit({ childId: 'c', redemptionId: 'r', cost: 0, balance: 7 }),
    ).toMatchObject({
      success: false,
      error: { code: 'INVALID_LEDGER_ENTRY' },
    });
    expect(createRedemptionRefund({ childId: 'c', redemptionId: 'r', cost: 7 }).amount).toBe(7);
  });
});

describe('Experience and skill levels (RN-35, RN-36)', () => {
  it('gives two experience for autonomous trust tasks', () => {
    expect(experienceFor({ confirmationLevel: 'TRUST', helpRequested: false })).toBe(2);
    expect(experienceFor({ confirmationLevel: 'TRUST', helpRequested: true })).toBe(1);
    expect(experienceFor({ confirmationLevel: 'GUARDIAN', helpRequested: false })).toBe(1);
  });

  it.each([
    [0, 'EXPLORING', 'PRACTICING', 5],
    [4, 'EXPLORING', 'PRACTICING', 1],
    [5, 'PRACTICING', 'MASTERING', 10],
    [15, 'MASTERING', 'TEACHING', 15],
    [30, 'TEACHING', undefined, undefined],
    [99, 'TEACHING', undefined, undefined],
  ] as const)('maps %i experience to %s', (experience, level, nextLevel, missing) => {
    expect(skillProgressFor(experience)).toEqual({
      experience,
      level,
      nextLevel,
      experienceToNextLevel: missing,
    });
  });
});

describe('Achievements (RN-37)', () => {
  const stats = {
    approvedOccurrences: 10,
    autonomousOccurrences: 2,
    activeDays: 5,
    skillExperience: [6, 0],
  };

  it('grants reached milestones', () => {
    expect(evaluateAchievements(stats, [])).toEqual([
      'FIRST_TASK',
      'TEN_TASKS',
      'FIVE_ACTIVE_DAYS',
      'FIRST_SKILL_PRACTICING',
    ]);
  });

  it('never grants twice nor removes earned achievements', () => {
    expect(evaluateAchievements(stats, ['FIRST_TASK', 'TEN_TASKS'])).not.toContain('FIRST_TASK');
    expect(
      evaluateAchievements(
        { approvedOccurrences: 0, autonomousOccurrences: 0, activeDays: 0, skillExperience: [] },
        ['FIFTY_TASKS'],
      ),
    ).toEqual([]);
  });
});
