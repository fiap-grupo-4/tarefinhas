import { describe, expect, it } from 'vitest';
import { createTask, updateTask } from './task';

const input = {
  id: '00000000-0000-4000-8000-000000000001',
  familyId: '00000000-0000-4000-8000-000000000002',
  categoryId: '00000000-0000-4000-8000-000000000003',
  title: 'Pack the backpack',
  icon: 'backpack',
  recurrence: { type: 'DAILY' },
  period: 'MORNING',
  confirmationLevel: 'TRUST',
  points: 5,
  freeOrder: false,
  archived: false,
};

function created(overrides: object = {}) {
  const result = createTask({ ...input, ...overrides });
  if (!result.success) throw new Error(result.error.code);
  return result.data;
}

describe('Task support level', () => {
  it('defaults to full support', () => {
    expect(created().supportLevel).toBe('FULL');
  });

  it('accepts the three levels and nothing else', () => {
    for (const supportLevel of ['FULL', 'MILESTONES', 'TASK_ONLY']) {
      expect(created({ supportLevel }).supportLevel).toBe(supportLevel);
    }
    expect(createTask({ ...input, supportLevel: 'NONE' }).success).toBe(false);
  });

  it('keeps the current level when an update does not mention it', () => {
    const task = created({ supportLevel: 'TASK_ONLY' });
    expect(updateTask(task, { title: 'Renamed' })).toMatchObject({
      success: true,
      data: { supportLevel: 'TASK_ONLY' },
    });
    expect(updateTask(task, { supportLevel: 'MILESTONES' })).toMatchObject({
      success: true,
      data: { supportLevel: 'MILESTONES' },
    });
  });
});
