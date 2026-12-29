import type { DaySummary } from '@app/domain';
import { describe, expect, it } from 'vitest';
import { weekCells, weekSummaryLine, weekTotals } from './week';

const days: DaySummary[] = [
  { day: '2030-01-06', done: 3, pending: 0, awaitingConfirmation: 1, notDone: 0 },
  { day: '2030-01-07', done: 2, pending: 1, awaitingConfirmation: 0, notDone: 1 },
  { day: '2030-01-08', done: 0, pending: 2, awaitingConfirmation: 0, notDone: 0 },
];

describe('weekCells', () => {
  it('gives each day its done, waiting and not done counts', () => {
    const [monday, tuesday] = weekCells(days, '2030-01-07');
    expect(monday).toMatchObject({ day: '2030-01-06', done: 3, waiting: 1, notDone: 0 });
    expect(tuesday).toMatchObject({ done: 2, waiting: 0, notDone: 1, isToday: true });
  });

  it('marks the days after today as not yet reached', () => {
    const cells = weekCells(days, '2030-01-07');
    expect(cells.map((cell) => cell.isFuture)).toEqual([false, false, true]);
  });

  it('names the weekday, abbreviated, and the day number', () => {
    const [monday] = weekCells(days, '2030-01-07');
    expect(monday).toMatchObject({ weekday: 'dom', dayNumber: 6 });
  });
});

describe('weekTotals', () => {
  it('adds the days of every child, and counts the pending items of today when the week holds it', () => {
    const totals = weekTotals([days, days], '2030-01-07');
    expect(totals).toEqual({ done: 10, pending: 2, pendingScope: 'today' });
  });

  it('counts the pending items of the whole week when the week does not hold today', () => {
    const totals = weekTotals([days, days], '2031-03-01');
    expect(totals).toEqual({ done: 10, pending: 6, pendingScope: 'week' });
  });
});

describe('weekSummaryLine', () => {
  it('sums the days of one child, in the singular and the plural', () => {
    expect(weekSummaryLine(days)).toBe('5 feitas · 1 aguardando · 1 não feita');
    expect(weekSummaryLine([days[0]!])).toBe('3 feitas · 1 aguardando · 0 não feitas');
  });
});
