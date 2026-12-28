import { describe, expect, it } from 'vitest';
import { weekdayOf, type Points } from '../shared';
import {
  applyTaskChangeToOccurrences,
  archiveTask,
  chooseOption,
  completeStep,
  createTask,
  ensureStepsCompleted,
  generationWindow,
  isHiddenByChoice,
  moveOccurrence,
  occursOn,
  planOccurrences,
  reorderFreeOrderOccurrences,
  transitionFocusSession,
  updateTask,
  validateChoiceGroup,
  visibleOccurrencesForChoices,
  type Occurrence,
  type Task,
} from '.';

const taskId = '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f301';
const childA = '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f302';
const childB = '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f303';

function buildTask(overrides: Partial<Task> = {}): Task {
  const result = createTask({
    id: taskId,
    familyId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f304',
    categoryId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f305',
    title: 'Escovar os dentes',
    icon: 'tooth',
    recurrence: { type: 'DAILY' },
    period: 'MORNING',
    confirmationLevel: 'TRUST',
    points: 5,
    freeOrder: false,
    archived: false,
    ...overrides,
  });
  if (!result.success) throw result.error;
  return result.data;
}

function buildOccurrence(overrides: Partial<Occurrence> = {}): Occurrence {
  return {
    id: 'occurrence',
    taskId,
    childId: childA,
    day: '2026-12-17',
    status: 'PENDING',
    position: 0,
    currentStep: 0,
    pointsSnapshot: 5 as Points,
    titleSnapshot: 'Escovar os dentes',
    ...overrides,
  };
}

describe('Recurrence schedule (RN-10)', () => {
  it.each([
    [{ type: 'ONCE', date: '2026-12-16' }, '2026-12-16', true],
    [{ type: 'ONCE', date: '2026-12-16' }, '2026-12-17', false],
    [{ type: 'DAILY' }, '2026-12-19', true],
    [{ type: 'WEEKDAYS', days: [1, 3, 5] }, '2026-12-16', true],
    [{ type: 'WEEKDAYS', days: [1, 3, 5] }, '2026-12-17', false],
    [{ type: 'WEEKLY', weekday: 0 }, '2026-12-20', true],
    [{ type: 'WEEKLY', weekday: 0 }, '2026-12-21', false],
  ] as const)('%j on %s is %s', (recurrence, day, expected) => {
    expect(occursOn(recurrence as Task['recurrence'], day)).toBe(expected);
  });
});

describe('Occurrence generation (RN-12)', () => {
  it('covers the current and the next week', () => {
    expect(generationWindow('2026-12-16')).toEqual({ from: '2026-12-16', to: '2026-12-26' });
  });

  it('generates one occurrence per assigned child and day', () => {
    const planned = planOccurrences({
      tasks: [buildTask()],
      assignments: [
        { taskId, childId: childA },
        { taskId, childId: childB },
      ],
      existing: [],
      from: '2026-12-16',
      to: '2026-12-18',
    });
    expect(planned).toHaveLength(6);
    expect(planned[0]).toMatchObject({
      status: 'PENDING',
      pointsSnapshot: 5,
      titleSnapshot: 'Escovar os dentes',
    });
  });

  it('does not duplicate occurrences when run twice', () => {
    const input = {
      tasks: [buildTask({ recurrence: { type: 'WEEKDAYS', days: [3] } })],
      assignments: [{ taskId, childId: childA }],
      from: '2026-12-16',
      to: '2026-12-26',
    };
    const first = planOccurrences({ ...input, existing: [] });
    expect(first).toHaveLength(2);
    expect(planOccurrences({ ...input, existing: first })).toEqual([]);
  });

  it('skips archived tasks and archived children (RN-08)', () => {
    expect(
      planOccurrences({
        tasks: [buildTask({ archived: true })],
        assignments: [{ taskId, childId: childA }],
        existing: [],
        from: '2026-12-16',
        to: '2026-12-16',
      }),
    ).toEqual([]);
    expect(
      planOccurrences({
        tasks: [buildTask()],
        assignments: [{ taskId, childId: childA }],
        archivedChildIds: new Set([childA]),
        existing: [],
        from: '2026-12-16',
        to: '2026-12-16',
      }),
    ).toEqual([]);
  });

  it('generates a single occurrence for a one-time task', () => {
    const planned = planOccurrences({
      tasks: [buildTask({ recurrence: { type: 'ONCE', date: '2026-12-18' } })],
      assignments: [{ taskId, childId: childA }],
      existing: [],
      from: '2026-12-16',
      to: '2026-12-26',
    });
    expect(planned.map((occurrence) => occurrence.day)).toEqual(['2026-12-18']);
  });
});

describe('Task editing (RN-13, RN-14)', () => {
  it('updates and validates changes', () => {
    const task = buildTask();
    expect(updateTask(task, { points: 20 })).toMatchObject({ success: true, data: { points: 20 } });
    expect(updateTask(task, { points: 200 })).toMatchObject({
      success: false,
      error: { code: 'INVALID_TASK' },
    });
  });

  it('requires sequential step positions', () => {
    const step = (position: number) => ({
      id: `018f0b7e-6f6b-7c66-9a7f-0a1a0a45f39${position}`,
      position,
      text: `Etapa ${position}`,
    });
    expect(createTask({ ...buildTask(), steps: [step(1), step(2)] }).success).toBe(true);
    expect(createTask({ ...buildTask(), steps: [step(1), step(3)] }).success).toBe(false);
  });

  it('changes only future occurrences that were not started', () => {
    const task = buildTask({ title: 'Escovar bem os dentes', points: 8 as Points });
    const occurrences = [
      buildOccurrence({ id: 'future' }),
      buildOccurrence({ id: 'past', day: '2026-12-10' }),
      buildOccurrence({ id: 'started', status: 'IN_PROGRESS' }),
      buildOccurrence({ id: 'approved', status: 'APPROVED' }),
    ];
    const plan = applyTaskChangeToOccurrences(task, occurrences, '2026-12-16', [childA]);
    expect(plan.update.map((occurrence) => occurrence.id)).toEqual(['future']);
    expect(plan.update[0]).toMatchObject({
      titleSnapshot: 'Escovar bem os dentes',
      pointsSnapshot: 8,
    });
    expect(plan.remove).toEqual([]);
  });

  it('removes future pending occurrences that the new recurrence no longer produces', () => {
    const task = buildTask({ recurrence: { type: 'WEEKLY', weekday: weekdayOf('2026-12-18') } });
    const plan = applyTaskChangeToOccurrences(
      task,
      [
        buildOccurrence({ id: 'off-day', day: '2026-12-17' }),
        buildOccurrence({ id: 'on-day', day: '2026-12-18' }),
      ],
      '2026-12-16',
      [childA],
    );
    expect(plan.remove).toEqual(['off-day']);
    expect(plan.update.map((occurrence) => occurrence.id)).toEqual(['on-day']);
  });

  it('removes future pending occurrences of a child who is no longer assigned', () => {
    const plan = applyTaskChangeToOccurrences(
      buildTask(),
      [buildOccurrence({ id: 'removed-child', childId: childB })],
      '2026-12-16',
      [childA],
    );
    expect(plan).toEqual({ update: [], remove: ['removed-child'] });
  });

  it('keeps started occurrences, today included, even when they no longer match', () => {
    const task = buildTask({ recurrence: { type: 'WEEKLY', weekday: weekdayOf('2026-12-18') } });
    const plan = applyTaskChangeToOccurrences(
      task,
      [
        buildOccurrence({ id: 'started-later', day: '2026-12-17', currentStep: 1 }),
        buildOccurrence({ id: 'started-today', day: '2026-12-16', status: 'IN_PROGRESS' }),
      ],
      '2026-12-16',
      [childA],
    );
    expect(plan).toEqual({ update: [], remove: [] });
  });

  it('removes future not started occurrences when archived', () => {
    const plan = applyTaskChangeToOccurrences(
      archiveTask(buildTask()),
      [buildOccurrence({ id: 'future' }), buildOccurrence({ id: 'approved', status: 'APPROVED' })],
      '2026-12-16',
      [childA],
    );
    expect(plan).toEqual({ update: [], remove: ['future'] });
  });
});

describe('Guided session (RN-19 to RN-21)', () => {
  it('completes steps in order', () => {
    expect(completeStep({ status: 'IN_PROGRESS', currentStep: 0 }, 3, 1)).toEqual({
      success: true,
      data: 1,
    });
    expect(completeStep({ status: 'IN_PROGRESS', currentStep: 0 }, 3, 2)).toMatchObject({
      success: false,
      error: { code: 'STEP_OUT_OF_ORDER' },
    });
    expect(completeStep({ status: 'IN_PROGRESS', currentStep: 3 }, 3, 4).success).toBe(false);
    expect(completeStep({ status: 'PENDING', currentStep: 0 }, 3, 1)).toMatchObject({
      success: false,
      error: { code: 'INVALID_TRANSITION' },
    });
  });

  it('allows submitting only after the last step', () => {
    expect(ensureStepsCompleted({ currentStep: 2 }, 3)).toMatchObject({
      success: false,
      error: { code: 'STEPS_INCOMPLETE' },
    });
    expect(ensureStepsCompleted({ currentStep: 3 }, 3).success).toBe(true);
    expect(ensureStepsCompleted({ currentStep: 0 }, 0).success).toBe(true);
  });

  it('pauses the focus session without finishing the task', () => {
    expect(transitionFocusSession('RUNNING', 'PAUSE')).toEqual({ success: true, data: 'PAUSED' });
    expect(transitionFocusSession('RUNNING', 'TIME_ELAPSED')).toEqual({
      success: true,
      data: 'TIME_UP',
    });
    expect(transitionFocusSession('TIME_UP', 'EXTEND')).toEqual({ success: true, data: 'RUNNING' });
    expect(transitionFocusSession('FINISHED', 'RESUME').success).toBe(false);
  });
});

describe('I choose (RN-22 to RN-24)', () => {
  const group = { id: 'group', familyId: 'family', title: 'Escolha', taskIds: ['a', 'b', 'c'] };

  it('requires two or three distinct options', () => {
    expect(validateChoiceGroup(group).success).toBe(true);
    expect(validateChoiceGroup({ ...group, taskIds: ['a'] }).success).toBe(false);
    expect(validateChoiceGroup({ ...group, taskIds: ['a', 'b', 'c', 'd'] }).success).toBe(false);
    expect(validateChoiceGroup({ ...group, taskIds: ['a', 'a'] })).toMatchObject({
      success: false,
      error: { code: 'INVALID_CHOICE_GROUP' },
    });
  });

  it('accepts a choice and allows changing while pending', () => {
    const first = chooseOption({ group, childId: childA, day: '2026-12-16', taskId: 'a' });
    expect(first).toMatchObject({ success: true, data: { chosenTaskId: 'a' } });
    if (!first.success) return;
    expect(
      chooseOption({
        group,
        childId: childA,
        day: '2026-12-16',
        taskId: 'b',
        current: first.data,
        currentOccurrence: { status: 'PENDING' },
      }).success,
    ).toBe(true);
    expect(
      chooseOption({
        group,
        childId: childA,
        day: '2026-12-16',
        taskId: 'b',
        current: first.data,
        currentOccurrence: { status: 'IN_PROGRESS' },
      }),
    ).toMatchObject({ success: false, error: { code: 'CHOICE_LOCKED' } });
  });

  it('rejects tasks outside the group', () => {
    expect(chooseOption({ group, childId: childA, day: '2026-12-16', taskId: 'z' })).toMatchObject({
      success: false,
      error: { code: 'INVALID_CHOICE' },
    });
  });

  it('hides options that were not chosen', () => {
    const choices = [
      { choiceGroupId: 'group', childId: childA, day: '2026-12-16', chosenTaskId: 'b' },
    ];
    const occurrences = ['a', 'b', 'c', 'free'].map((id) => ({
      taskId: id,
      childId: childA,
      day: '2026-12-16',
    }));
    expect(
      visibleOccurrencesForChoices(occurrences, [group], choices).map((entry) => entry.taskId),
    ).toEqual(['b', 'free']);
    expect(isHiddenByChoice({ taskId: 'a', childId: childA, day: '2026-12-16' }, [group], [])).toBe(
      true,
    );
  });

  it('reorders only free-order tasks of the same period', () => {
    const items = [
      { id: '1', period: 'MORNING', freeOrder: true, position: 0 },
      { id: '2', period: 'MORNING', freeOrder: true, position: 0 },
      { id: '3', period: 'MORNING', freeOrder: false, position: 0 },
    ] as const;
    expect(reorderFreeOrderOccurrences(items, 'MORNING', ['2', '1'])).toMatchObject({
      success: true,
      data: [
        { id: '2', position: 1 },
        { id: '1', position: 2 },
      ],
    });
    expect(reorderFreeOrderOccurrences(items, 'MORNING', ['3', '1', '2'])).toMatchObject({
      success: false,
      error: { code: 'INVALID_ORDER' },
    });
  });

  it('moves items with up and down buttons', () => {
    expect(moveOccurrence(['a', 'b', 'c'], 'b', 'UP')).toEqual(['b', 'a', 'c']);
    expect(moveOccurrence(['a', 'b', 'c'], 'b', 'DOWN')).toEqual(['a', 'c', 'b']);
    expect(moveOccurrence(['a', 'b', 'c'], 'a', 'UP')).toEqual(['a', 'b', 'c']);
  });
});
