import { describe, expect, it } from 'vitest';
import { groupByPeriod, selectFocus, summarizeWeek, type MyDayItem } from '.';

function occurrence(
  id: string,
  overrides: Partial<Extract<MyDayItem, { kind: 'OCCURRENCE' }>> = {},
): MyDayItem {
  return {
    kind: 'OCCURRENCE',
    id,
    period: 'MORNING',
    position: 0,
    status: 'PENDING',
    title: id,
    ...overrides,
  };
}

describe('My day (RN-18)', () => {
  it('groups items by period and sorts by position and time', () => {
    const groups = groupByPeriod([
      occurrence('late', { scheduledTime: '10:00' }),
      occurrence('early', { scheduledTime: '07:00' }),
      { kind: 'SCHOOL_EVENT', id: 'exam', period: 'AFTERNOON', title: 'Prova' },
    ]);
    expect(groups.MORNING.map((item) => item.id)).toEqual(['early', 'late']);
    expect(groups.AFTERNOON.map((item) => item.id)).toEqual(['exam']);
    expect(groups.NIGHT).toEqual([]);
  });

  it('highlights the first unfinished activity of the current period', () => {
    const focus = selectFocus(
      [
        occurrence('done', { scheduledTime: '07:00', status: 'APPROVED' }),
        occurrence('sent', { scheduledTime: '07:30', status: 'SUBMITTED' }),
        occurrence('next', { scheduledTime: '08:00' }),
        occurrence('later', { scheduledTime: '09:00' }),
      ],
      'MORNING',
    );
    expect(focus).toMatchObject({ type: 'HIGHLIGHT', item: { id: 'next' } });
  });

  it('follows the order defined by the child (RN-22)', () => {
    const focus = selectFocus(
      [occurrence('a', { position: 2 }), occurrence('b', { position: 1 })],
      'MORNING',
    );
    expect(focus).toMatchObject({ type: 'HIGHLIGHT', item: { id: 'b' } });
  });

  it('treats returned activities as a new attempt', () => {
    expect(selectFocus([occurrence('again', { status: 'RETURNED' })], 'MORNING')).toMatchObject({
      type: 'HIGHLIGHT',
      item: { id: 'again' },
    });
  });

  it('shows a pause when only later periods have activities', () => {
    expect(selectFocus([occurrence('night', { period: 'NIGHT' })], 'AFTERNOON')).toMatchObject({
      type: 'PAUSE',
      next: { id: 'night' },
    });
  });

  it('celebrates when everything is done', () => {
    expect(selectFocus([occurrence('done', { status: 'APPROVED' })], 'MORNING')).toEqual({
      type: 'CELEBRATION',
    });
  });
});

describe('Weekly panel (RN-17)', () => {
  it('counts the states per day', () => {
    expect(
      summarizeWeek(
        ['2026-12-14', '2026-12-15'],
        [
          { day: '2026-12-14', status: 'APPROVED' },
          { day: '2026-12-14', status: 'SUBMITTED' },
          { day: '2026-12-14', status: 'NOT_DONE' },
          { day: '2026-12-15', status: 'PENDING' },
          { day: '2026-12-15', status: 'RETURNED' },
          { day: '2026-12-30', status: 'PENDING' },
        ],
      ),
    ).toEqual([
      { day: '2026-12-14', done: 1, pending: 0, awaitingConfirmation: 1, notDone: 1 },
      { day: '2026-12-15', done: 0, pending: 2, awaitingConfirmation: 0, notDone: 0 },
    ]);
  });
});
