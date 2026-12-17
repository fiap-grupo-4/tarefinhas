import { businessRules, DomainError, fail, ok, type Result } from '../shared';
import type { Occurrence } from './occurrence';

export interface ChoiceGroup {
  id: string;
  familyId: string;
  title: string;
  taskIds: string[];
}

export interface DailyChoice {
  choiceGroupId: string;
  childId: string;
  day: string;
  chosenTaskId: string;
}

type OccurrenceKey = Pick<Occurrence, 'taskId' | 'childId' | 'day'>;

export function validateChoiceGroup(group: ChoiceGroup): Result<ChoiceGroup, DomainError> {
  const unique = new Set(group.taskIds);
  const { minOptions, maxOptions } = businessRules.choiceGroup;
  if (
    unique.size !== group.taskIds.length ||
    unique.size < minOptions ||
    unique.size > maxOptions
  ) {
    return fail(
      new DomainError(
        'INVALID_CHOICE_GROUP',
        `A choice group needs ${minOptions} to ${maxOptions} distinct tasks`,
      ),
    );
  }
  return ok(group);
}

export function chooseOption(input: {
  group: ChoiceGroup;
  childId: string;
  day: string;
  taskId: string;
  current?: DailyChoice | undefined;
  currentOccurrence?: Pick<Occurrence, 'status'> | undefined;
}): Result<DailyChoice, DomainError> {
  if (!input.group.taskIds.includes(input.taskId)) {
    return fail(new DomainError('INVALID_CHOICE', 'Task is not an option of this group'));
  }
  if (
    input.current &&
    input.current.chosenTaskId !== input.taskId &&
    input.currentOccurrence &&
    input.currentOccurrence.status !== 'PENDING'
  ) {
    return fail(
      new DomainError('CHOICE_LOCKED', 'The choice can only change while the task is pending'),
    );
  }
  return ok({
    choiceGroupId: input.group.id,
    childId: input.childId,
    day: input.day,
    chosenTaskId: input.taskId,
  });
}

export function isHiddenByChoice(
  occurrence: OccurrenceKey,
  groups: readonly ChoiceGroup[],
  choices: readonly DailyChoice[],
): boolean {
  const group = groups.find((entry) => entry.taskIds.includes(occurrence.taskId));
  if (!group) return false;
  const choice = choices.find(
    (entry) =>
      entry.choiceGroupId === group.id &&
      entry.childId === occurrence.childId &&
      entry.day === occurrence.day,
  );
  return choice?.chosenTaskId !== occurrence.taskId;
}

export function visibleOccurrencesForChoices<T extends OccurrenceKey>(
  occurrences: readonly T[],
  groups: readonly ChoiceGroup[],
  choices: readonly DailyChoice[],
): T[] {
  return occurrences.filter((occurrence) => !isHiddenByChoice(occurrence, groups, choices));
}
