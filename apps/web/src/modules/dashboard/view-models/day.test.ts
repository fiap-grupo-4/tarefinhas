import type { MyDayEntry } from '@app/application';
import { describe, expect, it } from 'vitest';
import { countDayStates, dayEvents, dayOccurrences, shiftDay } from './day';

const occurrence = (id: string, period: 'MORNING' | 'NIGHT') => ({
  kind: 'OCCURRENCE' as const,
  id,
  period,
  position: 1,
  status: 'PENDING' as const,
  title: id,
  icon: 'check',
});

const schoolEvent: MyDayEntry = {
  kind: 'SCHOOL_EVENT',
  id: 'exam',
  period: 'AFTERNOON',
  title: 'Prova',
  icon: 'school',
};

describe('dayOccurrences', () => {
  it('groups the tasks by period and leaves the school events out', () => {
    const groups = dayOccurrences([
      occurrence('night', 'NIGHT'),
      occurrence('morning', 'MORNING'),
      schoolEvent,
    ]);
    expect(groups.MORNING.map((item) => item.id)).toEqual(['morning']);
    expect(groups.AFTERNOON).toEqual([]);
    expect(groups.NIGHT.map((item) => item.id)).toEqual(['night']);
  });
});

describe('dayEvents', () => {
  it('keeps only the school events', () => {
    expect(dayEvents([occurrence('night', 'NIGHT'), schoolEvent])).toEqual([schoolEvent]);
  });
});

describe('shiftDay', () => {
  it('moves by calendar days across month and year ends', () => {
    expect(shiftDay('2030-12-31', 1)).toBe('2031-01-01');
    expect(shiftDay('2030-03-01', -1)).toBe('2030-02-28');
  });
});

describe('countDayStates', () => {
  it('counts what is approved, waiting for the parent, still open and not done', () => {
    const states = [
      { ...occurrence('a', 'MORNING'), status: 'APPROVED' as const },
      { ...occurrence('b', 'MORNING'), status: 'SUBMITTED' as const },
      { ...occurrence('c', 'NIGHT'), status: 'RETURNED' as const },
      { ...occurrence('d', 'NIGHT'), status: 'NOT_DONE' as const },
    ];
    expect(countDayStates(states)).toEqual({ approved: 1, waiting: 1, pending: 1, notDone: 1 });
  });
});
