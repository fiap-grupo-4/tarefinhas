import {
  answerHelpRequest,
  DomainError,
  fail,
  ok,
  openHelpRequest,
  type HelpAnswer,
  type HelpRequestStatus,
  type Result,
} from '@app/domain';
import type { ChildContext, GuardianContext } from '../../../shared/actor';
import type { Clock } from '../../../shared/clock';
import type { UnitOfWork } from '../../../shared/db';
import type { EventPublisher } from '../../../shared/events';
import type { TasksRepository } from '../../tasks';
import type { HelpRepository } from '../repositories/help-repository';

export interface HelpRepositories {
  help: HelpRepository;
  tasks: TasksRepository;
}

export interface HelpRequestView {
  helpRequestId: string;
  status: HelpRequestStatus;
}

export function createHelpUseCases(deps: {
  uow: UnitOfWork<HelpRepositories>;
  clock: Clock;
  events: EventPublisher;
}) {
  return {
    async requestHelp(
      child: ChildContext,
      occurrenceId: string,
    ): Promise<Result<HelpRequestView, DomainError>> {
      const result = await deps.uow.transaction(async ({ help, tasks }) => {
        const occurrence = await tasks.findOccurrence(occurrenceId, { forUpdate: true });
        if (
          !occurrence ||
          occurrence.childId !== child.childId ||
          occurrence.familyId !== child.familyId
        ) {
          return fail(new DomainError('NOT_FOUND', 'Occurrence not found'));
        }
        const opened = openHelpRequest({
          id: 'pending',
          occurrenceId,
          childId: child.childId,
          familyId: child.familyId,
          occurrenceStatus: occurrence.status,
          hasActiveRequest: await help.hasActiveRequest(occurrenceId),
          now: deps.clock.now(),
        });
        if (!opened.success) return opened;
        const { id: _pending, ...request } = opened.data;
        const helpRequestId = await help.insert(request);
        await tasks.updateOccurrence(occurrenceId, { helpRequested: true });
        return ok({ helpRequestId, status: opened.data.status });
      });
      if (result.success) {
        await deps.events.publish('HelpRequested', {
          familyId: child.familyId,
          childId: child.childId,
          occurrenceId,
          helpRequestId: result.data.helpRequestId,
        });
      }
      return result;
    },

    async answer(
      guardian: GuardianContext,
      helpRequestId: string,
      answer: HelpAnswer,
    ): Promise<Result<HelpRequestView, DomainError>> {
      const result = await deps.uow.transaction(async ({ help }) => {
        const request = await help.find(helpRequestId, { forUpdate: true });
        if (!request || request.familyId !== guardian.familyId) {
          return fail(new DomainError('NOT_FOUND', 'Help request not found'));
        }
        const answered = answerHelpRequest(request, answer, guardian.guardianId);
        if (!answered.success) return answered;
        await help.update(request.id, answered.data.status, answered.data.answeredBy);
        return ok({
          helpRequestId: request.id,
          status: answered.data.status,
          childId: request.childId,
        });
      });
      if (!result.success) return result;
      const { childId, ...view } = result.data;
      await deps.events.publish('HelpAnswered', {
        familyId: guardian.familyId,
        childId,
        helpRequestId,
        answer,
        guardianId: guardian.guardianId,
      });
      return ok(view);
    },
  };
}

export type HelpUseCases = ReturnType<typeof createHelpUseCases>;
