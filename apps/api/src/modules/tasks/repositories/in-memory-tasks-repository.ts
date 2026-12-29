import type { ChoiceGroup, DailyChoice, Occurrence, PlannedOccurrence, Points } from '@app/domain';
import type {
  OccurrencePatch,
  OccurrenceRecord,
  TaskAggregate,
  TasksRepository,
} from './tasks-repository';

export class InMemoryTasksRepository implements TasksRepository {
  readonly occurrences = new Map<string, OccurrenceRecord>();
  readonly tasks = new Map<string, TaskAggregate>();
  readonly choiceGroups = new Map<string, ChoiceGroup>();
  readonly dailyChoices: DailyChoice[] = [];
  timezone = 'America/Sao_Paulo';
  private sequence = 0;

  async familyTimezone() {
    return this.timezone;
  }

  async findOccurrence(id: string) {
    const occurrence = this.occurrences.get(id);
    return occurrence ? { ...occurrence } : undefined;
  }

  async findOccurrenceByTask(taskId: string, childId: string, day: string) {
    return [...this.occurrences.values()].find(
      (occurrence) =>
        occurrence.taskId === taskId && occurrence.childId === childId && occurrence.day === day,
    );
  }

  async listChildDayOccurrences(childId: string, day: string) {
    return [...this.occurrences.values()].filter(
      (occurrence) => occurrence.childId === childId && occurrence.day === day,
    );
  }

  async updateOccurrence(id: string, patch: OccurrencePatch) {
    const current = this.occurrences.get(id);
    if (!current) return;
    const { submittedAt: _submittedAt, decidedAt: _decidedAt, ...rest } = patch;
    this.occurrences.set(id, { ...current, ...rest });
  }

  async findTask(taskId: string, options?: { familyId?: string }) {
    const aggregate = this.tasks.get(taskId);
    if (options?.familyId && aggregate?.task.familyId !== options.familyId) return undefined;
    return aggregate;
  }

  async listTaskOccurrences(taskId: string, fromDay: string): Promise<Occurrence[]> {
    return [...this.occurrences.values()]
      .filter((occurrence) => occurrence.taskId === taskId && occurrence.day >= fromDay)
      .map((occurrence) => ({
        id: occurrence.id,
        taskId: occurrence.taskId,
        childId: occurrence.childId,
        day: occurrence.day,
        status: occurrence.status,
        position: occurrence.position,
        currentStep: occurrence.currentStep,
        evidencePath: occurrence.evidencePath,
        pointsSnapshot: occurrence.pointsSnapshot as Points,
        titleSnapshot: occurrence.titleSnapshot,
      }));
  }

  async insertOccurrences(familyId: string, occurrences: PlannedOccurrence[]) {
    let inserted = 0;
    for (const occurrence of occurrences) {
      if (await this.findOccurrenceByTask(occurrence.taskId, occurrence.childId, occurrence.day))
        continue;
      const aggregate = this.tasks.get(occurrence.taskId);
      this.sequence += 1;
      const id = `generated-${this.sequence}`;
      this.occurrences.set(id, {
        ...occurrence,
        id,
        familyId,
        evidencePath: undefined,
        helpRequested: false,
        confirmationLevel: aggregate?.task.confirmationLevel ?? 'GUARDIAN',
        stepCount: aggregate?.task.steps?.length ?? 0,
        skillId: 'skill',
        period: aggregate?.task.period ?? 'MORNING',
        freeOrder: aggregate?.task.freeOrder ?? false,
      });
      inserted += 1;
    }
    return inserted;
  }

  async updateOccurrenceSnapshots(
    occurrences: Pick<Occurrence, 'id' | 'titleSnapshot' | 'pointsSnapshot'>[],
  ) {
    for (const occurrence of occurrences) {
      const current = this.occurrences.get(occurrence.id);
      if (current?.status === 'PENDING')
        this.occurrences.set(occurrence.id, { ...current, ...occurrence });
    }
  }

  async deleteOccurrences(ids: string[]) {
    const deleted: string[] = [];
    for (const id of ids) {
      const occurrence = this.occurrences.get(id);
      if (occurrence?.status !== 'PENDING' || occurrence.helpRequested) continue;
      this.occurrences.delete(id);
      deleted.push(id);
    }
    return deleted;
  }

  async findChoiceGroup(id: string) {
    return this.choiceGroups.get(id);
  }

  async findDailyChoice(groupId: string, childId: string, day: string) {
    return this.dailyChoices.find(
      (choice) =>
        choice.choiceGroupId === groupId && choice.childId === childId && choice.day === day,
    );
  }

  async saveDailyChoice(choice: DailyChoice) {
    const index = this.dailyChoices.findIndex(
      (item) =>
        item.choiceGroupId === choice.choiceGroupId &&
        item.childId === choice.childId &&
        item.day === choice.day,
    );
    const value = {
      choiceGroupId: choice.choiceGroupId,
      childId: choice.childId,
      day: choice.day,
      chosenTaskId: choice.chosenTaskId,
    };
    if (index >= 0) this.dailyChoices[index] = value;
    else this.dailyChoices.push(value);
  }
}
