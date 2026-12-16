import {
  approveOccurrence,
  DomainError,
  fail,
  ok,
  returnOccurrence,
  toApprovalItemResult,
  type ApprovalDecision,
  type ApprovalItemResult,
  type OccurrenceStatus,
  type Result,
} from '@app/domain';
import type { GuardianContext } from '../../../shared/actor';
import type { Clock } from '../../../shared/clock';
import type { UnitOfWork } from '../../../shared/db';
import type { EventPublisher } from '../../../shared/events';
import { creditApproval, type GamificationRepository } from '../../gamification';
import type { TasksRepository } from '../../tasks';
import type { ApprovalsRepository } from '../repositories/approvals-repository';

export interface ConfirmationRepositories {
  tasks: TasksRepository;
  approvals: ApprovalsRepository;
  gamification: GamificationRepository;
}

export interface DecisionInput {
  occurrenceId: string;
  decision: ApprovalDecision;
  message?: string | undefined;
}

export interface DecisionResult {
  occurrenceId: string;
  status: OccurrenceStatus;
  pointsCredited: number;
  experienceGained: number;
  balance: number;
}

export function createConfirmationUseCases(deps: {
  uow: UnitOfWork<ConfirmationRepositories>;
  clock: Clock;
  events: EventPublisher;
}) {
  async function decide(
    guardian: GuardianContext,
    input: DecisionInput,
  ): Promise<Result<DecisionResult, DomainError>> {
    const result = await deps.uow.transaction(async ({ tasks, approvals, gamification }) => {
      const occurrence = await tasks.findOccurrence(input.occurrenceId, { forUpdate: true });
      if (!occurrence || occurrence.familyId !== guardian.familyId) {
        return fail(new DomainError('NOT_FOUND', 'Occurrence not found'));
      }
      const now = deps.clock.now();
      const record =
        input.decision === 'APPROVE'
          ? approveOccurrence(occurrence, guardian.guardianId, now)
          : returnOccurrence(occurrence, guardian.guardianId, input.message, now);
      if (!record.success) return record;

      const status: OccurrenceStatus = input.decision === 'APPROVE' ? 'APPROVED' : 'RETURNED';
      await tasks.updateOccurrence(occurrence.id, { status, decidedAt: now });
      await approvals.insert({
        ...record.data,
        familyId: occurrence.familyId,
        childId: occurrence.childId,
      });
      const credit =
        status === 'APPROVED'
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
        occurrenceId: occurrence.id,
        childId: occurrence.childId,
        status,
        ...credit,
        balance: await gamification.balanceOf(occurrence.childId),
      });
    });

    if (!result.success) return result;
    const { childId, ...data } = result.data;
    if (data.status === 'APPROVED') {
      await deps.events.publish('OccurrenceApproved', {
        familyId: guardian.familyId,
        childId,
        occurrenceId: data.occurrenceId,
        approvedBy: guardian.guardianId,
      });
    } else {
      await deps.events.publish('OccurrenceReturned', {
        familyId: guardian.familyId,
        childId,
        occurrenceId: data.occurrenceId,
        returnedBy: guardian.guardianId,
      });
    }
    return ok(data);
  }

  return {
    decide,

    async approveBatch(
      guardian: GuardianContext,
      occurrenceIds: string[],
    ): Promise<ApprovalItemResult[]> {
      const results: ApprovalItemResult[] = [];
      for (const occurrenceId of [...new Set(occurrenceIds)]) {
        const decision = await decide(guardian, { occurrenceId, decision: 'APPROVE' });
        results.push(
          decision.success
            ? { occurrenceId, outcome: 'APPROVED' }
            : toApprovalItemResult(occurrenceId, decision),
        );
      }
      return results;
    },

    history(guardian: GuardianContext, options: { childId?: string | undefined; limit: number }) {
      return deps.uow.read.approvals.history(guardian.familyId, options);
    },
  };
}

export type ConfirmationUseCases = ReturnType<typeof createConfirmationUseCases>;
