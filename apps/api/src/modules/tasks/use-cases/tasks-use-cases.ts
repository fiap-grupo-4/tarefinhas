import {
  applyTaskChangeToOccurrences,
  chooseOption,
  completeStep,
  confirmationStrategyFor,
  defaultFamilyTimezone,
  DomainError,
  ensureStepsCompleted,
  fail,
  generationWindow,
  localDateIn,
  ok,
  planOccurrences,
  reorderFreeOrderOccurrences,
  transitionOccurrence,
  type OccurrenceStatus,
  type Period,
  type Result,
} from '@app/domain';
import type { ChildContext, GuardianContext } from '../../../shared/actor';
import type { Clock } from '../../../shared/clock';
import type { UnitOfWork } from '../../../shared/db';
import type { EventPublisher } from '../../../shared/events';
import type { StorageGateway } from '../../../shared/storage';
import { creditApproval, type GamificationRepository } from '../../gamification';
import { createEvidencePath, isEvidencePathOf, type EvidenceExtension } from '../evidence-path';
import type { OccurrenceRecord, TasksRepository } from '../repositories/tasks-repository';

export interface TasksRepositories {
  tasks: TasksRepository;
  gamification: GamificationRepository;
}

export interface TasksUseCaseDeps {
  uow: UnitOfWork<TasksRepositories>;
  clock: Clock;
  events: EventPublisher;
  storage: StorageGateway;
}

export interface OccurrenceState {
  id: string;
  status: OccurrenceStatus;
  currentStep: number;
}

export interface SubmitResult extends OccurrenceState {
  pointsCredited: number;
  experienceGained: number;
  balance: number;
}

const notFound = () => fail(new DomainError('NOT_FOUND', 'Occurrence not found'));

function ownedBy(
  occurrence: OccurrenceRecord | undefined,
  child: ChildContext,
): occurrence is OccurrenceRecord {
  return (
    occurrence !== undefined &&
    occurrence.childId === child.childId &&
    occurrence.familyId === child.familyId
  );
}

function stateOf(occurrence: OccurrenceRecord): OccurrenceState {
  return { id: occurrence.id, status: occurrence.status, currentStep: occurrence.currentStep };
}

export function createTasksUseCases(deps: TasksUseCaseDeps) {
  async function familyToday(repository: TasksRepository, familyId: string): Promise<string> {
    const timezone = (await repository.familyTimezone(familyId)) ?? defaultFamilyTimezone;
    return localDateIn(timezone, deps.clock.now());
  }

  return {
    startOccurrence(
      child: ChildContext,
      occurrenceId: string,
    ): Promise<Result<OccurrenceState, DomainError>> {
      return deps.uow.transaction(async ({ tasks }) => {
        const occurrence = await tasks.findOccurrence(occurrenceId, { forUpdate: true });
        if (!ownedBy(occurrence, child)) return notFound();
        const next = transitionOccurrence(occurrence.status, occurrence.confirmationLevel, 'START');
        if (!next.success) return next;
        await tasks.updateOccurrence(occurrence.id, { status: next.data });
        return ok({ ...stateOf(occurrence), status: next.data });
      });
    },

    completeStep(
      child: ChildContext,
      occurrenceId: string,
      position: number,
    ): Promise<Result<OccurrenceState, DomainError>> {
      return deps.uow.transaction(async ({ tasks }) => {
        const occurrence = await tasks.findOccurrence(occurrenceId, { forUpdate: true });
        if (!ownedBy(occurrence, child)) return notFound();
        const step = completeStep(occurrence, occurrence.stepCount, position);
        if (!step.success) return step;
        await tasks.updateOccurrence(occurrence.id, { currentStep: step.data });
        return ok({ ...stateOf(occurrence), currentStep: step.data });
      });
    },

    async submitOccurrence(
      child: ChildContext,
      occurrenceId: string,
      input: { evidencePath?: string | undefined },
    ): Promise<Result<SubmitResult, DomainError>> {
      const result = await deps.uow.transaction(async ({ tasks, gamification }) => {
        const occurrence = await tasks.findOccurrence(occurrenceId, { forUpdate: true });
        if (!ownedBy(occurrence, child)) return notFound();
        const steps = ensureStepsCompleted(occurrence, occurrence.stepCount);
        if (!steps.success) return steps;

        const evidencePath = input.evidencePath ?? occurrence.evidencePath;
        if (
          evidencePath &&
          !isEvidencePathOf({ ...child, occurrenceId: occurrence.id }, evidencePath)
        ) {
          return fail(
            new DomainError('EVIDENCE_REQUIRED', 'Evidence must be uploaded for this occurrence'),
          );
        }
        const outcome = confirmationStrategyFor(occurrence.confirmationLevel).submit({
          status: occurrence.status,
          evidencePath,
        });
        if (!outcome.success) return outcome;

        const now = deps.clock.now();
        await tasks.updateOccurrence(occurrence.id, {
          status: outcome.data.status,
          submittedAt: now,
          ...(evidencePath ? { evidencePath } : {}),
          ...(outcome.data.creditsNow ? { decidedAt: now } : {}),
        });
        const credit = outcome.data.creditsNow
          ? await creditApproval(gamification, {
              familyId: occurrence.familyId,
              childId: occurrence.childId,
              occurrenceId: occurrence.id,
              from: occurrence.status,
              pointsSnapshot: occurrence.pointsSnapshot,
              confirmationLevel: occurrence.confirmationLevel,
              helpRequested: occurrence.helpRequested,
              skillId: occurrence.skillId,
            })
          : { pointsCredited: 0, experienceGained: 0 };
        return ok({
          ...stateOf(occurrence),
          status: outcome.data.status,
          ...credit,
          balance: await gamification.balanceOf(occurrence.childId),
        });
      });

      if (result.success && result.data.status === 'APPROVED') {
        await deps.events.publish('OccurrenceApproved', {
          familyId: child.familyId,
          childId: child.childId,
          occurrenceId,
        });
      }
      return result;
    },

    reorder(
      child: ChildContext,
      input: { day: string; period: Period; orderedIds: string[] },
    ): Promise<Result<{ id: string; position: number }[], DomainError>> {
      return deps.uow.transaction(async ({ tasks }) => {
        const occurrences = await tasks.listChildDayOccurrences(child.childId, input.day);
        const reordered = reorderFreeOrderOccurrences(occurrences, input.period, input.orderedIds);
        if (!reordered.success) return reordered;
        for (const occurrence of reordered.data) {
          await tasks.updateOccurrence(occurrence.id, { position: occurrence.position });
        }
        return ok(reordered.data.map(({ id, position }) => ({ id, position })));
      });
    },

    choose(
      child: ChildContext,
      groupId: string,
      input: { day: string; taskId: string },
    ): Promise<Result<{ chosenTaskId: string; occurrenceId: string }, DomainError>> {
      return deps.uow.transaction(async ({ tasks }) => {
        const group = await tasks.findChoiceGroup(groupId);
        if (!group || group.familyId !== child.familyId) {
          return fail(new DomainError('NOT_FOUND', 'Choice group not found'));
        }
        const chosenOccurrence = await tasks.findOccurrenceByTask(
          input.taskId,
          child.childId,
          input.day,
        );
        if (!chosenOccurrence) {
          return fail(new DomainError('INVALID_CHOICE', 'This option is not planned for the day'));
        }
        const current = await tasks.findDailyChoice(groupId, child.childId, input.day);
        const currentOccurrence = current
          ? await tasks.findOccurrenceByTask(current.chosenTaskId, child.childId, input.day)
          : undefined;
        const choice = chooseOption({
          group,
          childId: child.childId,
          day: input.day,
          taskId: input.taskId,
          current,
          currentOccurrence,
        });
        if (!choice.success) return choice;
        await tasks.saveDailyChoice({ ...choice.data, familyId: child.familyId });
        return ok({ chosenTaskId: choice.data.chosenTaskId, occurrenceId: chosenOccurrence.id });
      });
    },

    syncTaskOccurrences(
      guardian: GuardianContext,
      taskId: string,
    ): Promise<Result<{ created: number; updated: number; removed: number }, DomainError>> {
      return deps.uow.transaction(async ({ tasks }) => {
        // The task row is locked before anything is read: two syncs of one task run one after the
        // other, and a sync that waited for an archive reads the archived task, not the old one.
        const aggregate = await tasks.findTask(taskId, {
          familyId: guardian.familyId,
          forNoKeyUpdate: true,
        });
        if (!aggregate) {
          return fail(new DomainError('NOT_FOUND', 'Task not found'));
        }
        const today = await familyToday(tasks, guardian.familyId);
        const existing = await tasks.listTaskOccurrences(taskId, today);
        const changes = applyTaskChangeToOccurrences(
          aggregate.task,
          existing,
          today,
          aggregate.childIds,
        );
        await tasks.updateOccurrenceSnapshots(changes.update);
        const deleted = await tasks.deleteOccurrences(changes.remove);

        const window = generationWindow(today);
        const planned = planOccurrences({
          tasks: [aggregate.task],
          assignments: aggregate.childIds.map((childId) => ({ taskId, childId })),
          archivedChildIds: new Set(aggregate.archivedChildIds),
          existing: existing.filter((occurrence) => !deleted.includes(occurrence.id)),
          from: window.from,
          to: window.to,
        });
        const created = await tasks.insertOccurrences(guardian.familyId, planned);
        return ok({ created, updated: changes.update.length, removed: deleted.length });
      });
    },

    async createEvidenceUploadUrl(
      child: ChildContext,
      occurrenceId: string,
      extension: EvidenceExtension,
    ): Promise<Result<{ path: string; signedUrl: string; token: string }, DomainError>> {
      const occurrence = await deps.uow.read.tasks.findOccurrence(occurrenceId);
      if (!ownedBy(occurrence, child)) return notFound();
      if (occurrence.confirmationLevel !== 'EVIDENCE' || occurrence.status !== 'IN_PROGRESS') {
        return fail(
          new DomainError(
            'INVALID_TRANSITION',
            'Evidence is only accepted while doing an evidence task',
          ),
        );
      }
      const path = createEvidencePath(
        { ...child, occurrenceId: occurrence.id },
        deps.clock.now(),
        extension,
      );
      const upload = await deps.storage.createSignedUploadUrl(path);
      return ok({ path, ...upload });
    },
  };
}

export type TasksUseCases = ReturnType<typeof createTasksUseCases>;
