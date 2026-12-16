import { describe, expect, it } from 'vitest';
import { answerHelpRequest, isActiveHelpRequest, openHelpRequest } from '.';

const now = new Date('2026-12-16T12:00:00.000Z');
const base = {
  id: 'h',
  occurrenceId: 'o',
  childId: 'c',
  familyId: 'f',
  hasActiveRequest: false,
  now,
};

describe('Help requests (RN-42 to RN-45)', () => {
  it.each(['PENDING', 'IN_PROGRESS', 'RETURNED'] as const)(
    'can be opened for %s occurrences',
    (status) => {
      expect(openHelpRequest({ ...base, occurrenceStatus: status })).toMatchObject({
        success: true,
        data: { status: 'OPEN' },
      });
    },
  );

  it.each(['SUBMITTED', 'APPROVED', 'NOT_DONE'] as const)(
    'cannot be opened for %s occurrences',
    (status) => {
      expect(openHelpRequest({ ...base, occurrenceStatus: status })).toMatchObject({
        success: false,
        error: { code: 'HELP_NOT_ALLOWED' },
      });
    },
  );

  it('allows only one open request per occurrence', () => {
    expect(
      openHelpRequest({ ...base, occurrenceStatus: 'PENDING', hasActiveRequest: true }),
    ).toMatchObject({
      success: false,
      error: { code: 'HELP_REQUEST_ALREADY_OPEN' },
    });
  });

  it('is answered by a guardian until resolved', () => {
    const opened = openHelpRequest({ ...base, occurrenceStatus: 'PENDING' });
    if (!opened.success) throw opened.error;
    const onTheWay = answerHelpRequest(opened.data, 'ON_THE_WAY', 'g1');
    expect(onTheWay).toMatchObject({
      success: true,
      data: { status: 'ON_THE_WAY', answeredBy: 'g1' },
    });
    if (!onTheWay.success) return;
    expect(answerHelpRequest(onTheWay.data, 'ON_THE_WAY', 'g2')).toMatchObject({
      success: true,
      data: { answeredBy: 'g1' },
    });
    const resolved = answerHelpRequest(onTheWay.data, 'RESOLVED', 'g2');
    expect(resolved).toMatchObject({ success: true, data: { status: 'RESOLVED' } });
    if (!resolved.success) return;
    expect(isActiveHelpRequest(resolved.data.status)).toBe(false);
    expect(answerHelpRequest(resolved.data, 'ON_THE_WAY', 'g1')).toMatchObject({
      success: false,
      error: { code: 'HELP_REQUEST_CLOSED' },
    });
  });
});
