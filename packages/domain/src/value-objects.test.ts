import { describe, expect, it } from 'vitest';
import { createPoints } from './points';
import { periodForTime } from './period';
import { createRecurrence } from './recurrence';
import { createTask } from './task';

const validTask = {
  id: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f001',
  familyId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f002',
  categoryId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f003',
  title: 'Arrumar a mochila',
  icon: 'backpack',
  recurrence: { type: 'DAILY' },
  period: 'MORNING',
  confirmationLevel: 'GUARDIAN',
  points: 10,
  freeOrder: false,
  archived: false,
};

describe('Points', () => {
  it.each([0, 1, 100])('accepts %i points', (value) => {
    const result = createPoints(value);
    expect(result.success).toBe(true);
  });

  it.each([-1, 101, 1.5, Number.NaN])('rejects %s points', (value) => {
    const result = createPoints(value);
    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_POINTS' } });
  });
});

describe('Period', () => {
  it.each([
    ['00:00', 'MORNING'],
    ['11:59', 'MORNING'],
    ['12:00', 'AFTERNOON'],
    ['17:59', 'AFTERNOON'],
    ['18:00', 'NIGHT'],
    ['23:59', 'NIGHT'],
  ])('maps %s to %s', (time, period) => {
    expect(periodForTime(time)).toEqual({ success: true, data: period });
  });

  it.each(['24:00', '12:60', 'noon', '12'])('rejects %s', (time) => {
    expect(periodForTime(time)).toMatchObject({
      success: false,
      error: { code: 'INVALID_PERIOD' },
    });
  });
});

describe('Recurrence', () => {
  it.each([
    { type: 'ONCE', date: '2026-12-08' },
    { type: 'DAILY' },
    { type: 'WEEKDAYS', days: [1, 3, 5] },
    { type: 'WEEKLY', weekday: 1 },
  ])('accepts supported recurrence $type', (recurrence) => {
    expect(createRecurrence(recurrence).success).toBe(true);
  });

  it('rejects an empty weekday selection', () => {
    expect(createRecurrence({ type: 'WEEKDAYS', days: [] })).toMatchObject({
      success: false,
      error: { code: 'INVALID_RECURRENCE' },
    });
  });
});

describe('Task', () => {
  it('validates all required task fields', () => {
    const result = createTask(validTask);
    expect(result.success).toBe(true);
  });

  it('accepts a scheduled time instead of a period', () => {
    const { period: _period, ...withoutPeriod } = validTask;
    expect(createTask({ ...withoutPeriod, scheduledTime: '07:30' }).success).toBe(true);
  });

  it('requires a period or scheduled time', () => {
    const { period: _period, ...task } = validTask;
    expect(createTask(task)).toMatchObject({ success: false, error: { code: 'INVALID_TASK' } });
  });

  it.each(['title', 'icon', 'categoryId', 'recurrence', 'confirmationLevel', 'points'])(
    'requires %s',
    (field) => {
      const task = { ...validTask, [field]: undefined };
      expect(createTask(task).success).toBe(false);
    },
  );

  it('enforces the points range through task validation', () => {
    expect(createTask({ ...validTask, points: 101 }).success).toBe(false);
  });
});
