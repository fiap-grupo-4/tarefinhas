import { describe, expect, it } from 'vitest';
import { createUseCases } from './in-memory-application';
import { createSampleFamily } from './sample-family';

describe('weekly panel', () => {
  it('leaves out the alternative the child did not choose', async () => {
    const { backend, children, tasks, choiceGroupId } = createSampleFamily();
    backend.activeChildId = children.lia;
    const day = backend.dayAfter(0);
    const drawing = [...backend.occurrences.values()].find(
      (entry) =>
        entry.taskId === tasks.drawing && entry.childId === children.lia && entry.day === day,
    )!;
    backend.occurrences.set(drawing.id, { ...drawing, status: 'SUBMITTED' });
    const submittedRows = async () => {
      const rows = await backend.weeklyPanel.occurrences(children.lia, day, day);
      return rows.success ? rows.data.filter((row) => row.status === 'SUBMITTED').length : -1;
    };
    expect(await submittedRows()).toBe(1);

    const chosen = await createUseCases(backend).tasks.chooseOption.execute({
      choiceGroupId,
      day,
      taskId: tasks.readBook,
    });
    expect(chosen.success).toBe(true);
    expect(await submittedRows()).toBe(0);
  });
});
