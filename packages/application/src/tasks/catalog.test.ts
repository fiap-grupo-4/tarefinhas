import { describe, expect, it } from 'vitest';
import { createSampleFamily, createUseCases } from '../testing';

describe('ListCategories', () => {
  it('lists the categories with their skills', async () => {
    const useCases = createUseCases(createSampleFamily().backend);
    const result = await useCases.tasks.listCategories.execute();
    expect(result.success && result.data).toContainEqual(
      expect.objectContaining({ name: 'Higiene', icon: 'tooth', skill: 'SELF_CARE' }),
    );
  });
});

describe('CreateChoiceGroup (RN-23)', () => {
  const setup = () => {
    const sample = createSampleFamily();
    return { ...sample, useCases: createUseCases(sample.backend) };
  };

  it('groups two tasks under one title', async () => {
    const { useCases, familyId, tasks, backend } = setup();
    const result = await useCases.tasks.createChoiceGroup.execute({
      familyId,
      title: '  Morning pick  ',
      taskIds: [tasks.brushTeeth, tasks.homework],
    });
    expect(result.success && result.data).toMatchObject({
      familyId,
      title: 'Morning pick',
      taskIds: [tasks.brushTeeth, tasks.homework],
    });
    const groupId = result.success ? result.data.id : '';
    expect(backend.tasks.get(tasks.homework)?.task.choiceGroupId).toBe(groupId);
  });

  it('rejects wrong sizes, repeated tasks and blank titles', async () => {
    const { useCases, familyId, tasks } = setup();
    const { brushTeeth, homework, tidyRoom, readBook } = tasks;
    for (const input of [
      { title: 'One', taskIds: [brushTeeth] },
      { title: 'Four', taskIds: [brushTeeth, homework, tidyRoom, readBook] },
      { title: 'Twice', taskIds: [brushTeeth, brushTeeth] },
      { title: '   ', taskIds: [brushTeeth, homework] },
    ]) {
      expect(await useCases.tasks.createChoiceGroup.execute({ familyId, ...input })).toMatchObject({
        success: false,
        error: { code: 'INVALID_CHOICE_GROUP' },
      });
    }
  });

  it('does not take a task that already belongs to a group, nor an unknown one', async () => {
    const { useCases, familyId, tasks, backend } = setup();
    for (const other of [tasks.drawing, backend.uuid()]) {
      expect(
        await useCases.tasks.createChoiceGroup.execute({
          familyId,
          title: 'Pick',
          taskIds: [tasks.brushTeeth, other],
        }),
      ).toMatchObject({ success: false, error: { code: 'INVALID_CHOICE_GROUP' } });
    }
    expect(backend.tasks.get(tasks.brushTeeth)?.task.choiceGroupId).toBeUndefined();
  });
});

describe('Task support level', () => {
  it('reaches my day entries', async () => {
    const { backend, children, tasks } = createSampleFamily();
    const useCases = createUseCases(backend);
    await useCases.tasks.updateTask.execute({
      taskId: tasks.homework,
      expectedUpdatedAt: backend.taskVersion(tasks.homework),
      changes: { supportLevel: 'MILESTONES' },
    });
    const items = await backend.myDay.items(children.lia, backend.today());
    expect(items.success && items.data).toContainEqual(
      expect.objectContaining({ taskId: tasks.homework, supportLevel: 'MILESTONES' }),
    );
  });

  it('is full when a new task does not choose one', async () => {
    const { backend, familyId, children } = createSampleFamily();
    const created = await createUseCases(backend).tasks.createTask.execute({
      familyId,
      childIds: [children.lia],
      task: {
        categoryId: backend.uuid(),
        title: 'Water the plants',
        icon: 'sprout',
        recurrence: { type: 'DAILY' },
        period: 'MORNING',
        confirmationLevel: 'TRUST',
        points: 5 as never,
        freeOrder: false,
      },
    });
    expect(created.success && created.data.task.supportLevel).toBe('FULL');
  });
});

describe('CreateChoiceGroup family', () => {
  it('refuses a family that is not the one of the signed-in guardian', async () => {
    const { backend, tasks } = createSampleFamily();
    const groups = backend.choiceGroups.size;
    const result = await createUseCases(backend).tasks.createChoiceGroup.execute({
      familyId: '00000000-0000-4000-8000-00000000beef',
      title: 'Morning pick',
      taskIds: [tasks.brushTeeth, tasks.homework],
    });
    expect(result).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } });
    expect(backend.choiceGroups.size).toBe(groups);
  });
});
