import { describe, expect, it } from 'vitest';
import {
  buildDailyDigest,
  childReminderFor,
  isDigestDue,
  localDateIn,
  localHourIn,
  notificationFor,
} from '.';

describe('Daily digest (RN-49)', () => {
  it('is not built without content', () => {
    expect(
      buildDailyDigest({
        pendingConfirmations: 0,
        redemptionsToDeliver: 0,
        upcomingSchoolEvents: [],
      }),
    ).toBeNull();
  });

  it('includes queue, redemptions and school events', () => {
    expect(
      buildDailyDigest({
        pendingConfirmations: 2,
        redemptionsToDeliver: 0,
        upcomingSchoolEvents: [{ title: 'Prova', day: '2026-12-18', childNickname: 'Lia' }],
      }),
    ).toMatchObject({ pendingConfirmations: 2, upcomingSchoolEvents: [{ title: 'Prova' }] });
  });

  it('is due at the chosen local hour', () => {
    const instant = new Date('2026-12-16T22:30:00.000Z');
    expect(localHourIn('America/Sao_Paulo', instant)).toBe(19);
    expect(localDateIn('America/Sao_Paulo', new Date('2026-12-17T02:00:00.000Z'))).toBe(
      '2026-12-16',
    );
    expect(isDigestDue('19:00', 19)).toBe(true);
    expect(isDigestDue('19:00', 20)).toBe(false);
    expect(isDigestDue(undefined, 19)).toBe(false);
  });
});

describe('Notification policy (RN-50, RN-51)', () => {
  it('notifies guardians immediately about help', () => {
    expect(notificationFor('HELP_REQUESTED', { childInFocusMode: true })).toEqual({
      audience: 'GUARDIANS',
      immediate: true,
    });
  });

  it('notifies the child about decisions outside of focus mode', () => {
    expect(notificationFor('OCCURRENCE_APPROVED', { childInFocusMode: false })).toEqual({
      audience: 'CHILD',
      immediate: true,
    });
    expect(notificationFor('OCCURRENCE_RETURNED', { childInFocusMode: true }).audience).toBe(
      'NONE',
    );
  });

  it('does not push submissions', () => {
    expect(notificationFor('OCCURRENCE_SUBMITTED', { childInFocusMode: false }).audience).toBe(
      'NONE',
    );
  });

  it('keeps reminders silent in low stimulus mode', () => {
    expect(childReminderFor({ remindersEnabled: true, lowStimulus: true })).toEqual({
      send: true,
      silent: true,
    });
    expect(childReminderFor({ remindersEnabled: false, lowStimulus: false }).send).toBe(false);
  });
});
