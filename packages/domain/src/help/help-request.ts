import { DomainError, fail, ok, type Result } from '../shared';
import { isOpenOccurrence, type OccurrenceStatus } from '../tasks';

export const helpRequestStatuses = ['OPEN', 'ON_THE_WAY', 'RESOLVED'] as const;
export type HelpRequestStatus = (typeof helpRequestStatuses)[number];

export const helpAnswers = ['ON_THE_WAY', 'RESOLVED'] as const;
export type HelpAnswer = (typeof helpAnswers)[number];

export interface HelpRequest {
  id: string;
  occurrenceId: string;
  childId: string;
  familyId: string;
  status: HelpRequestStatus;
  answeredBy?: string | undefined;
  createdAt: Date;
}

export function isActiveHelpRequest(status: HelpRequestStatus): boolean {
  return status !== 'RESOLVED';
}

export function openHelpRequest(input: {
  id: string;
  occurrenceId: string;
  childId: string;
  familyId: string;
  occurrenceStatus: OccurrenceStatus;
  hasActiveRequest: boolean;
  now: Date;
}): Result<HelpRequest, DomainError> {
  if (!isOpenOccurrence(input.occurrenceStatus)) {
    return fail(
      new DomainError('HELP_NOT_ALLOWED', 'Help can only be requested for unfinished tasks', {
        status: input.occurrenceStatus,
      }),
    );
  }
  if (input.hasActiveRequest) {
    return fail(
      new DomainError('HELP_REQUEST_ALREADY_OPEN', 'There is already an open help request'),
    );
  }
  return ok({
    id: input.id,
    occurrenceId: input.occurrenceId,
    childId: input.childId,
    familyId: input.familyId,
    status: 'OPEN',
    createdAt: input.now,
  });
}

export function answerHelpRequest(
  request: HelpRequest,
  answer: HelpAnswer,
  guardianId: string,
): Result<HelpRequest, DomainError> {
  if (request.status === 'RESOLVED') {
    return fail(new DomainError('HELP_REQUEST_CLOSED', 'Help request is already resolved'));
  }
  if (request.status === 'ON_THE_WAY' && answer === 'ON_THE_WAY') {
    return ok(request);
  }
  return ok({ ...request, status: answer, answeredBy: guardianId });
}
