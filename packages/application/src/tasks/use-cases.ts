import {
  archiveTask,
  createTask,
  fail,
  moveOccurrence,
  ok,
  updateTask,
  validateChoiceGroup,
  type ChoiceGroup,
  type Period,
  type SupportLevel,
  type Task,
} from '@app/domain';
import {
  appError,
  fromDomain,
  type IdempotencyKeyFactory,
  type IdGenerator,
  type UseCase,
} from '../shared';
import type { FamilyGateway } from '../account';
import type {
  Category,
  CategoryRepository,
  ChoiceGroupRepository,
  EvidenceFile,
  EvidenceUploader,
  OccurrenceCommandGateway,
  OccurrenceState,
  SubmissionResult,
  TaskRepository,
  TaskWithAssignments,
} from './ports';

export type TaskInput = Omit<Task, 'id' | 'familyId' | 'archived' | 'supportLevel'> & {
  /** Defaults to FULL on creation. */
  supportLevel?: SupportLevel | undefined;
  /** Chosen by the caller, so a retried create reuses the id instead of making a second task. */
  id?: string | undefined;
};

export interface SavedTask {
  task: Task;
  /** Version to send back on the next update. */
  updatedAt: string;
  /** The task is stored but its occurrences are stale: offer SyncTaskOccurrences. */
  occurrencesPending: boolean;
}

export type OccurrenceSync = { created: number; updated: number; removed: number };

// The save already happened, so a failed sync must not read as a failed save: that invites a
// retry of the whole command and, on creation, a duplicate.
async function syncAfterSave(commands: OccurrenceCommandGateway, task: Task, updatedAt: string) {
  const synced = await commands.syncTaskOccurrences(task.id);
  return ok<SavedTask>({ task, updatedAt, occurrencesPending: !synced.success });
}

function requireChildren(childIds: string[]) {
  return childIds.length > 0
    ? ok(undefined)
    : fail(appError('INVALID_TASK', 'A task needs at least one child', [{ path: ['childIds'] }]));
}

export class CreateTask implements UseCase<
  { familyId: string; task: TaskInput; childIds: string[] },
  SavedTask
> {
  constructor(
    private readonly deps: {
      tasks: TaskRepository;
      commands: OccurrenceCommandGateway;
      ids: IdGenerator;
    },
  ) {}

  async execute(input: {
    familyId: string;
    task: TaskInput;
    childIds: string[];
    signal?: CancelSignal | undefined;
  }) {
    const children = requireChildren(input.childIds);
    if (!children.success) return children;
    if (input.signal?.aborted) return CANCELLED();
    const task = fromDomain(
      createTask({
        ...input.task,
        id: input.task.id ?? this.deps.ids.next(),
        familyId: input.familyId,
        archived: false,
      }),
    );
    if (!task.success) return task;
    const saved = await this.deps.tasks.save(task.data, input.childIds);
    if (!saved.success) return saved;
    return syncAfterSave(this.deps.commands, task.data, saved.data);
  }
}

export interface UpdateTaskInput {
  taskId: string;
  /** `updatedAt` of the task the changes were made on. */
  expectedUpdatedAt: string;
  changes: Partial<TaskInput>;
  childIds?: string[];
  /** Aborted before the save: the save is not sent. Once sent, an abort does not undo it. */
  signal?: CancelSignal | undefined;
}

/** Any abort signal fits: the application layer does not depend on the DOM types. */
export interface CancelSignal {
  readonly aborted: boolean;
}

// The caller left: the save it asked for must not be sent after the read answers.
const CANCELLED = () =>
  fail(appError('CANCELLED', 'The command was cancelled before it was saved'));

export class UpdateTask implements UseCase<UpdateTaskInput, SavedTask> {
  constructor(
    private readonly deps: { tasks: TaskRepository; commands: OccurrenceCommandGateway },
  ) {}

  async execute(input: UpdateTaskInput) {
    const found = await this.deps.tasks.get(input.taskId);
    if (!found.success) return found;
    const current = found.data;
    if (!current) return fail(appError('NOT_FOUND', 'Task not found'));
    const childIds = input.childIds ?? current.childIds;
    const children = requireChildren(childIds);
    if (!children.success) return children;
    const task = fromDomain(updateTask(current.task, input.changes));
    if (!task.success) return task;
    if (input.signal?.aborted) return CANCELLED();
    const saved = await this.deps.tasks.save(task.data, childIds, input.expectedUpdatedAt);
    if (!saved.success) return saved;
    return syncAfterSave(this.deps.commands, task.data, saved.data);
  }
}

export class ArchiveTask implements UseCase<{ taskId: string }, SavedTask> {
  constructor(
    private readonly deps: { tasks: TaskRepository; commands: OccurrenceCommandGateway },
  ) {}

  async execute(input: { taskId: string; signal?: CancelSignal | undefined }) {
    const found = await this.deps.tasks.get(input.taskId);
    // A read that answers after the caller gave up, or fails, ends as a cancel: nothing was sent.
    if (input.signal?.aborted) return CANCELLED();
    if (!found.success) return found;
    if (!found.data) return fail(appError('NOT_FOUND', 'Task not found'));
    const archived = archiveTask(found.data.task);
    const saved = await this.deps.tasks.save(archived, found.data.childIds, found.data.updatedAt);
    if (!saved.success) return saved;
    return syncAfterSave(this.deps.commands, archived, saved.data);
  }
}

export class SyncTaskOccurrences implements UseCase<{ taskId: string }, OccurrenceSync> {
  constructor(private readonly commands: OccurrenceCommandGateway) {}

  execute(input: { taskId: string }) {
    return this.commands.syncTaskOccurrences(input.taskId);
  }
}

export class ListTasks implements UseCase<{ includeArchived?: boolean }, TaskWithAssignments[]> {
  constructor(private readonly tasks: TaskRepository) {}

  async execute(input: { includeArchived?: boolean } = {}) {
    return this.tasks.list(input);
  }
}

export class GetTask implements UseCase<{ taskId: string }, TaskWithAssignments> {
  constructor(private readonly tasks: TaskRepository) {}

  async execute(input: { taskId: string }) {
    const found = await this.tasks.get(input.taskId);
    if (!found.success) return found;
    return found.data ? ok(found.data) : fail(appError('NOT_FOUND', 'Task not found'));
  }
}

export class StartOccurrence implements UseCase<{ occurrenceId: string }, OccurrenceState> {
  constructor(
    private readonly deps: { commands: OccurrenceCommandGateway; keys: IdempotencyKeyFactory },
  ) {}

  execute(input: { occurrenceId: string }) {
    return this.deps.commands.start(input.occurrenceId, this.deps.keys.create());
  }
}

export class CompleteStep implements UseCase<
  { occurrenceId: string; position: number },
  OccurrenceState
> {
  constructor(
    private readonly deps: { commands: OccurrenceCommandGateway; keys: IdempotencyKeyFactory },
  ) {}

  execute(input: { occurrenceId: string; position: number }) {
    return this.deps.commands.completeStep(
      input.occurrenceId,
      input.position,
      this.deps.keys.create(),
    );
  }
}

export class SubmitOccurrence implements UseCase<
  { occurrenceId: string; evidence?: EvidenceFile | undefined },
  SubmissionResult
> {
  constructor(
    private readonly deps: {
      commands: OccurrenceCommandGateway;
      uploader: EvidenceUploader;
      keys: IdempotencyKeyFactory;
    },
  ) {}

  async execute(input: { occurrenceId: string; evidence?: EvidenceFile | undefined }) {
    let evidencePath: string | undefined;
    if (input.evidence) {
      const target = await this.deps.commands.createEvidenceUploadUrl(
        input.occurrenceId,
        input.evidence.extension,
      );
      if (!target.success) return target;
      const uploaded = await this.deps.uploader.upload(target.data, input.evidence);
      if (!uploaded.success) return uploaded;
      evidencePath = target.data.path;
    }
    return this.deps.commands.submit(input.occurrenceId, evidencePath, this.deps.keys.create());
  }
}

export class ChooseOption implements UseCase<
  { choiceGroupId: string; day: string; taskId: string },
  { chosenTaskId: string; occurrenceId: string }
> {
  constructor(
    private readonly deps: { commands: OccurrenceCommandGateway; keys: IdempotencyKeyFactory },
  ) {}

  execute(input: { choiceGroupId: string; day: string; taskId: string }) {
    return this.deps.commands.choose(
      input.choiceGroupId,
      { day: input.day, taskId: input.taskId },
      this.deps.keys.create(),
    );
  }
}

export interface ReorderInput {
  day: string;
  period: Period;
  orderedIds: string[];
  move?: { id: string; direction: 'UP' | 'DOWN' } | undefined;
}

export class ReorderTasks implements UseCase<ReorderInput, { id: string; position: number }[]> {
  constructor(
    private readonly deps: { commands: OccurrenceCommandGateway; keys: IdempotencyKeyFactory },
  ) {}

  async execute(input: ReorderInput) {
    const orderedIds = input.move
      ? moveOccurrence(input.orderedIds, input.move.id, input.move.direction)
      : input.orderedIds;
    if (new Set(orderedIds).size !== orderedIds.length || orderedIds.length === 0) {
      return fail(appError('INVALID_ORDER', 'Order must list each task once'));
    }
    return this.deps.commands.reorder(
      { day: input.day, period: input.period, orderedIds },
      this.deps.keys.create(),
    );
  }
}

export class ListCategories implements UseCase<void, Category[]> {
  constructor(private readonly categories: CategoryRepository) {}

  execute() {
    return this.categories.list();
  }
}

export interface CreateChoiceGroupInput {
  familyId: string;
  title: string;
  taskIds: string[];
}

export class CreateChoiceGroup implements UseCase<CreateChoiceGroupInput, ChoiceGroup> {
  constructor(
    private readonly deps: {
      choiceGroups: ChoiceGroupRepository;
      families: FamilyGateway;
      ids: IdGenerator;
    },
  ) {}

  async execute(input: CreateChoiceGroupInput) {
    const title = input.title.trim();
    if (!title || title.length > 80) {
      return fail(appError('INVALID_CHOICE_GROUP', 'A choice group needs a title'));
    }
    const group = fromDomain(
      validateChoiceGroup({
        id: this.deps.ids.next(),
        familyId: input.familyId,
        title,
        taskIds: input.taskIds,
      }),
    );
    if (!group.success) return group;
    // The group is created in the family of the session, whatever is passed in.
    const guardian = await this.deps.families.currentGuardian();
    if (!guardian.success) return guardian;
    if (guardian.data?.familyId !== input.familyId) {
      return fail(appError('FORBIDDEN', 'The group must belong to the family of the guardian'));
    }
    const saved = await this.deps.choiceGroups.create(group.data);
    return saved.success ? group : saved;
  }
}
