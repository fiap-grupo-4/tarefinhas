import { describe, expect, it } from 'vitest';
import { createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

describe('GetProgress and GetPointsStatement', () => {
  it('reports balance, skills and achievements after an approval', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const empty = await useCases.gamification.getProgress.execute({ childId: sample.children.lia });
    expect(empty.success && empty.data.balance).toBe(0);
    expect(empty.success && empty.data.achievements).toEqual([]);

    sample.backend.activeChildId = sample.children.lia;
    const occurrence = [...sample.backend.occurrences.values()].find(
      (entry) => entry.taskId === sample.tasks.brushTeeth && entry.childId === sample.children.lia,
    );
    const occurrenceId = occurrence?.id ?? '';
    await useCases.tasks.startOccurrence.execute({ occurrenceId });
    await useCases.tasks.submitOccurrence.execute({ occurrenceId });

    const progress = await useCases.gamification.getProgress.execute({
      childId: sample.children.lia,
    });
    expect(progress.success && progress.data.balance).toBe(5);
    expect(progress.success && progress.data.achievements).toContain('FIRST_TASK');
    const skill = progress.success ? progress.data.skills[0] : undefined;
    expect(skill?.experience).toBeGreaterThan(0);
    expect(skill?.level).toBeDefined();

    const statement = await useCases.gamification.getPointsStatement.execute({
      childId: sample.children.lia,
    });
    expect(statement.success && statement.data[0]?.amount).toBe(5);
    expect(statement.success && statement.data[0]?.reason).toBe('CREDIT_APPROVAL');
  });
});
