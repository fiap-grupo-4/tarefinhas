import type { ChoiceGroup, DefaultSkill, OccurrenceStatus, Period, Task } from '@app/domain';
import type { AppResult } from '../shared';

export interface TaskWithAssignments {
  task: Task;
  childIds: string[];
  /** Version of the stored task. Opaque: hand it back unchanged when saving over it. */
  updatedAt: string;
}

export interface TaskRepository {
  list(options?: { includeArchived?: boolean }): Promise<AppResult<TaskWithAssignments[]>>;
  get(id: string): Promise<AppResult<TaskWithAssignments | undefined>>;
  /**
   * Creates the task, or with `expectedUpdatedAt` replaces that version of it. Fails with CONFLICT
   * when the task was written since. Returns the new version.
   */
  save(task: Task, childIds: string[], expectedUpdatedAt?: string): Promise<AppResult<string>>;
}

export interface OccurrenceState {
  id: string;
  status: OccurrenceStatus;
  currentStep: number;
}

export interface SubmissionResult extends OccurrenceState {
  pointsCredited: number;
  experienceGained: number;
  balance: number;
}

export interface EvidenceFile {
  extension: 'jpg' | 'png' | 'webp';
  contentType: string;
  data: unknown;
}

export interface OccurrenceCommandGateway {
  start(occurrenceId: string, idempotencyKey: string): Promise<AppResult<OccurrenceState>>;
  completeStep(
    occurrenceId: string,
    position: number,
    idempotencyKey: string,
  ): Promise<AppResult<OccurrenceState>>;
  submit(
    occurrenceId: string,
    evidencePath: string | undefined,
    idempotencyKey: string,
  ): Promise<AppResult<SubmissionResult>>;
  reorder(
    input: { day: string; period: Period; orderedIds: string[] },
    idempotencyKey: string,
  ): Promise<AppResult<{ id: string; position: number }[]>>;
  choose(
    choiceGroupId: string,
    input: { day: string; taskId: string },
    idempotencyKey: string,
  ): Promise<AppResult<{ chosenTaskId: string; occurrenceId: string }>>;
  syncTaskOccurrences(
    taskId: string,
  ): Promise<AppResult<{ created: number; updated: number; removed: number }>>;
  createEvidenceUploadUrl(
    occurrenceId: string,
    extension: EvidenceFile['extension'],
  ): Promise<AppResult<{ path: string; signedUrl: string; token: string }>>;
}

export interface EvidenceUploader {
  upload(
    target: { path: string; signedUrl: string; token: string },
    file: EvidenceFile,
  ): Promise<AppResult<void>>;
}

export interface Category {
  id: string;
  /** Absent for the default categories shared by every family. */
  familyId?: string | undefined;
  skill: DefaultSkill;
  name: string;
  icon: string;
}

export interface CategoryRepository {
  list(): Promise<AppResult<Category[]>>;
}

export interface ChoiceGroupRepository {
  /**
   * Stores the group and attaches its tasks atomically. Fails with INVALID_CHOICE_GROUP when a
   * task is unknown, archived, from another family or already part of a group.
   */
  create(group: ChoiceGroup): Promise<AppResult<void>>;
}
