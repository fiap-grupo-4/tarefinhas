import type { DaySummary } from '@app/domain';
import { describe, expect, it } from 'vitest';
import { childSummary, weekCells, weekTotals } from './week';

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
  it('adds the days of every child and the pending items of today', () => {
    const totals = weekTotals([days, days], '2030-01-07');
    expect(totals).toEqual({ done: 10, pendingToday: 2 });
  });
});

describe('childSummary', () => {
  it('sums the done, waiting and not done days of one child', () => {
    expect(childSummary(days)).toEqual({ done: 5, waiting: 1, notDone: 1 });
  });
});
