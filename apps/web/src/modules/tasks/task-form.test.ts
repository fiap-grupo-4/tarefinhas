import { createTask, type Task } from '@app/domain';
import { describe, expect, it } from 'vitest';
import {
  emptyTaskForm,
  taskFormFromTask,
  toGroupRequest,
  toTaskInput,
  validateTaskForm,
  type TaskFormValues,
} from './task-form';

const CATEGORY = '00000000-0000-4000-8000-000000000003';
const LIA = '00000000-0000-4000-8000-000000000004';
const FAMILY = '00000000-0000-4000-8000-000000000002';
const TASK = '00000000-0000-4000-8000-000000000001';

function filled(overrides: Partial<TaskFormValues> = {}): TaskFormValues {
  return {
    ...emptyTaskForm({ categoryId: CATEGORY }),
    title: 'Arrumar a mochila',
    icon: 'backpack',
    childIds: [LIA],
    ...overrides,
  };
}

function savedTask(overrides: Partial<Task> = {}): Task {
  const result = createTask({
    id: TASK,
    familyId: FAMILY,
    categoryId: CATEGORY,
    title: 'Arrumar a mochila',
    icon: 'backpack',
    recurrence: { type: 'DAILY' },
    period: 'MORNING',
    confirmationLevel: 'TRUST',
    points: 5,
    freeOrder: false,
    archived: false,
    supportLevel: 'FULL',
    ...overrides,
  });
  if (!result.success) throw new Error(result.error.code);
  return result.data;
}

describe('task form validation', () => {
  it('asks for the title, the category and at least one child beside their fields', () => {
    const errors = validateTaskForm(emptyTaskForm({ categoryId: '' }));
    expect(errors.title).toBeTruthy();
    expect(errors.childIds).toBeTruthy();
    expect(errors.categoryId).toBeTruthy();
    expect(errors.childIds).toBeTruthy();
  });

  it('accepts a complete daily task', () => {
    expect(validateTaskForm(filled())).toEqual({});
  });

  it('refuses a title longer than the domain allows', () => {
    expect(validateTaskForm(filled({ title: 'x'.repeat(81) })).title).toBeTruthy();
  });

  it('needs a valid date for a one-off task', () => {
    const form = filled({ recurrenceType: 'ONCE', date: '31/02/2026' });
    expect(validateTaskForm(form).date).toBe('dateInvalid');
    expect(validateTaskForm({ ...form, date: '30/12/2026' }).date).toBeUndefined();
    expect(validateTaskForm({ ...form, date: '2026-12-30' }).date).toBe('dateInvalid');
  });

  it('refuses a new one-off date in the past, but keeps the date already saved', () => {
    const past = filled({ recurrenceType: 'ONCE', date: '01/12/2026' });
    const options = { today: '2026-12-28' };
    expect(validateTaskForm(past, options).date).toBe('datePast');
    expect(validateTaskForm(past, { ...options, savedDate: '2026-12-01' }).date).toBeUndefined();
    expect(validateTaskForm({ ...past, date: '28/12/2026' }, options).date).toBeUndefined();
  });

  it('keeps the stored one-off date as dd/mm/aaaa in the form and back as ISO', () => {
    const task = createTask({
      id: '6f1c1a52-0c7e-4a4e-9a7e-000000000001',
      familyId: '6f1c1a52-0c7e-4a4e-9a7e-000000000002',
      categoryId: '6f1c1a52-0c7e-4a4e-9a7e-000000000003',
      title: 'Pagar a multa',
      icon: 'backpack',
      recurrence: { type: 'ONCE', date: '2026-12-31' },
      period: 'MORNING',
      confirmationLevel: 'TRUST',
      points: 5,
      freeOrder: false,
      archived: false,
      supportLevel: 'FULL',
    });
    if (!task.success) throw new Error('The fixture task is invalid');
    const form = taskFormFromTask(task.data, ['child-1']);
    expect(form.date).toBe('31/12/2026');
    expect(toTaskInput(form).input.recurrence).toEqual({ type: 'ONCE', date: '2026-12-31' });
  });

  it('needs at least one weekday for a weekday recurrence', () => {
    const form = filled({ recurrenceType: 'WEEKDAYS', weekdays: [] });
    expect(validateTaskForm(form).weekdays).toBeTruthy();
    expect(validateTaskForm({ ...form, weekdays: [1, 3] }).weekdays).toBeUndefined();
  });

  it('needs a time when the task has an exact time', () => {
    const form = filled({ timing: 'EXACT', time: '' });
    expect(validateTaskForm(form).time).toBeTruthy();
    expect(validateTaskForm({ ...form, time: '17:45' }).time).toBeUndefined();
  });

  it('accepts a blank timer and bounds the minutes otherwise', () => {
    expect(validateTaskForm(filled({ timerMinutes: '' })).timerMinutes).toBeUndefined();
    expect(validateTaskForm(filled({ timerMinutes: '30' })).timerMinutes).toBeUndefined();
    for (const timerMinutes of ['0', '241', 'dez']) {
      expect(validateTaskForm(filled({ timerMinutes })).timerMinutes).toBeTruthy();
    }
  });

  it('refuses a step without text', () => {
    const form = filled({ steps: [{ id: TASK, text: '  ' }] });
    expect(validateTaskForm(form).steps).toBeTruthy();
  });

  it('requires a group name and one or two other tasks when the task forms a group', () => {
    const base = filled({ choice: 'GROUP', groupTitle: '', groupMemberIds: [] });
    const errors = validateTaskForm(base);
    expect(errors.groupTitle).toBeTruthy();
    expect(errors.groupMemberIds).toBeTruthy();

    const three = filled({ choice: 'GROUP', groupTitle: 'Noite', groupMemberIds: ['a', 'b', 'c'] });
    expect(validateTaskForm(three).groupMemberIds).toBeTruthy();

    const ok = filled({ choice: 'GROUP', groupTitle: 'Noite', groupMemberIds: ['a', 'b'] });
    expect(validateTaskForm(ok)).toEqual({});
  });

  it('skips group rules when the task already belongs to a group', () => {
    const form = filled({ choice: 'GROUP', groupTitle: '', groupMemberIds: [] });
    expect(validateTaskForm(form, { groupLocked: true })).toEqual({});
  });
});

describe('task form to task input', () => {
  it('builds a task the domain accepts, with the period derived from the exact time', () => {
    const form = filled({ timing: 'EXACT', time: '17:45', timerMinutes: '20' });
    const { input, childIds } = toTaskInput(form);
    expect(input.scheduledTime).toBe('17:45');
    expect(input.period).toBe('AFTERNOON');
    expect(input.timerMinutes).toBe(20);
    expect(childIds).toEqual([LIA]);
    expect(createTask({ ...input, id: TASK, familyId: FAMILY, archived: false }).success).toBe(
      true,
    );
  });

  it('clears the exact time when a period is chosen', () => {
    const { input } = toTaskInput(filled({ timing: 'NIGHT' }));
    expect(input.period).toBe('NIGHT');
    expect(input.scheduledTime).toBeUndefined();
  });

  it('maps every recurrence to the domain shape', () => {
    expect(toTaskInput(filled({ recurrenceType: 'DAILY' })).input.recurrence).toEqual({
      type: 'DAILY',
    });
    expect(
      toTaskInput(filled({ recurrenceType: 'WEEKDAYS', weekdays: [5, 1] })).input.recurrence,
    ).toEqual({ type: 'WEEKDAYS', days: [1, 5] });
    expect(toTaskInput(filled({ recurrenceType: 'WEEKLY', weekday: 6 })).input.recurrence).toEqual({
      type: 'WEEKLY',
      weekday: 6,
    });
    expect(
      toTaskInput(filled({ recurrenceType: 'ONCE', date: '30/12/2026' })).input.recurrence,
    ).toEqual({ type: 'ONCE', date: '2026-12-30' });
  });

  it('numbers the steps from 1 in the order they were written', () => {
    const { input } = toTaskInput(
      filled({
        steps: [
          { id: '00000000-0000-4000-8000-000000000011', text: ' Guardar o caderno ' },
          { id: '00000000-0000-4000-8000-000000000012', text: 'Fechar o zíper' },
        ],
      }),
    );
    expect(input.steps).toEqual([
      { id: '00000000-0000-4000-8000-000000000011', position: 1, text: 'Guardar o caderno' },
      { id: '00000000-0000-4000-8000-000000000012', position: 2, text: 'Fechar o zíper' },
    ]);
  });

  it('sends free order for a free-order choice and keeps the saved flag for a group', () => {
    expect(toTaskInput(filled({ choice: 'FREE_ORDER' })).input.freeOrder).toBe(true);
    expect(toTaskInput(filled({ choice: 'GROUP', freeOrderSaved: false })).input.freeOrder).toBe(
      false,
    );
    expect(toTaskInput(filled({ choice: 'GROUP', freeOrderSaved: true })).input.freeOrder).toBe(
      true,
    );
    expect(toTaskInput(filled({ choice: 'NONE', freeOrderSaved: true })).input.freeOrder).toBe(
      false,
    );
  });

  it('does not let a pass through free order change a group task saved without it', () => {
    const groupTask = filled({ choice: 'GROUP', freeOrderSaved: false });
    const passed = { ...groupTask, choice: 'FREE_ORDER' as const };
    expect(toTaskInput({ ...passed, choice: 'GROUP' }).input.freeOrder).toBe(false);
  });

  it('asks for a group only when the choice is a group that is not locked', () => {
    const form = filled({ choice: 'GROUP', groupTitle: 'Noite', groupMemberIds: ['a'] });
    expect(toGroupRequest(form)).toEqual({ title: 'Noite', taskIds: ['a'] });
    expect(toGroupRequest(form, { groupLocked: true })).toBeUndefined();
    expect(toGroupRequest(filled({ choice: 'NONE' }))).toBeUndefined();
  });
});

describe('task form from a saved task', () => {
  it('reads back the exact time, the recurrence, the steps and the group', () => {
    const task = savedTask({
      period: undefined,
      scheduledTime: '07:30',
      recurrence: { type: 'WEEKDAYS', days: [1, 2] },
      timerMinutes: 15,
      steps: [{ id: '00000000-0000-4000-8000-000000000011', position: 1, text: 'Escovar' }],
      choiceGroupId: '00000000-0000-4000-8000-000000000099',
      supportLevel: 'MILESTONES',
    });
    const form = taskFormFromTask(task, [LIA]);
    expect(form).toMatchObject({
      timing: 'EXACT',
      time: '07:30',
      recurrenceType: 'WEEKDAYS',
      weekdays: [1, 2],
      timerMinutes: '15',
      supportLevel: 'MILESTONES',
      choice: 'GROUP',
      childIds: [LIA],
    });
    expect(form.steps).toEqual([{ id: '00000000-0000-4000-8000-000000000011', text: 'Escovar' }]);
  });
});

describe('editing keeps what the form does not show', () => {
  const task: Task = {
    id: '6f1c1a52-0c7e-4a4e-9a7e-000000000001',
    familyId: '6f1c1a52-0c7e-4a4e-9a7e-000000000002',
    categoryId: '6f1c1a52-0c7e-4a4e-9a7e-000000000003',
    choiceGroupId: '6f1c1a52-0c7e-4a4e-9a7e-000000000004',
    title: 'Guardar o caderno',
    icon: 'notebook-pen',
    steps: [
      {
        id: '6f1c1a52-0c7e-4a4e-9a7e-000000000005',
        position: 1,
        text: 'Abrir a mochila',
        image: 'steps/abrir.png',
      },
    ],
    recurrence: { type: 'WEEKDAYS', days: [1, 3] },
    scheduledTime: '17:45',
    period: 'AFTERNOON',
    timerMinutes: 20,
    confirmationLevel: 'GUARDIAN',
    points: 10 as Task['points'],
    freeOrder: true,
    archived: false,
    supportLevel: 'MILESTONES',
  };

  it('round-trips every stored field of a task that is in a group and free order', () => {
    const { input, childIds } = toTaskInput(taskFormFromTask(task, ['child-1']));
    expect(childIds).toEqual(['child-1']);
    expect(input).toEqual({
      categoryId: task.categoryId,
      title: task.title,
      icon: task.icon,
      recurrence: task.recurrence,
      period: 'AFTERNOON',
      scheduledTime: '17:45',
      timerMinutes: 20,
      confirmationLevel: 'GUARDIAN',
      points: task.points,
      freeOrder: true,
      steps: [
        { id: task.steps?.[0]?.id, position: 1, text: 'Abrir a mochila', image: 'steps/abrir.png' },
      ],
      supportLevel: 'MILESTONES',
    });
  });

  it('keeps free order when the guardian leaves the group choice alone', () => {
    const form = taskFormFromTask(task, ['child-1']);
    expect(toTaskInput({ ...form, title: 'Outro título' }).input.freeOrder).toBe(true);
  });

  it('drops free order only when the guardian picks another choice', () => {
    const form = taskFormFromTask(task, ['child-1']);
    expect(toTaskInput({ ...form, choice: 'NONE' }).input.freeOrder).toBe(false);
  });
});
