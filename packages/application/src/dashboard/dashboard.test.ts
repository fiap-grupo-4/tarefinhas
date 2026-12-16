import { describe, expect, it } from 'vitest';
import { createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

describe('GetMyDay', () => {
  it('groups items by period and flags pending choices', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const result = await useCases.dashboard.getMyDay.execute({ childId: sample.children.lia });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.day).toBe(sample.backend.today());
    expect(result.data.currentPeriod).toBe('MORNING');
    expect(result.data.periods.MORNING.map((item) => item.title)).toEqual(['Escovar os dentes']);
    expect(result.data.periods.AFTERNOON.map((item) => item.title)).toEqual(['Lição de casa']);
    expect(result.data.pendingChoiceGroupIds).toEqual([sample.choiceGroupId]);
  });

  it('shows school events on the timeline', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const examDay = sample.backend.dayAfter(2);
    const result = await useCases.dashboard.getMyDay.execute({
      childId: sample.children.lia,
      day: examDay,
    });
    expect(
      result.success &&
        result.data.periods.MORNING.some(
          (item) => item.kind === 'SCHOOL_EVENT' && item.schoolEventType === 'EXAM',
        ),
    ).toBe(true);
  });
});

describe('GetWeeklyPanel', () => {
  it('summarizes seven days from the start of the week', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const result = await useCases.dashboard.getWeeklyPanel.execute({
      childId: sample.children.lia,
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.days.length).toBe(7);
    const today = result.data.days.find((day) => day.day === sample.backend.today());
    expect(today?.pending).toBe(5);
  });
});
