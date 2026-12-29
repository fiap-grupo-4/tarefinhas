import { fail, type HelpAnswer, type HelpRequestStatus } from '@app/domain';
import { appError, type AppResult, type IdempotencyKeyFactory, type UseCase } from '../shared';

export interface HelpRequestSummary {
  id: string;
  occurrenceId: string;
  childId: string;
  childNickname: string;
  taskTitle: string;
  status: HelpRequestStatus;
  createdAt: string;
}

/** `day` is the day of the occurrence the child asked help with. */
export interface DayHelpRequest extends HelpRequestSummary {
  day: string;
}

export interface HelpRequestRange {
  childId: string;
  /** Inclusive, YYYY-MM-DD. */
  from: string;
  to: string;
}

export interface HelpGateway {
  request(
    occurrenceId: string,
    idempotencyKey: string,
  ): Promise<AppResult<{ helpRequestId: string; status: HelpRequestStatus }>>;
  answer(
    helpRequestId: string,
    answer: HelpAnswer,
    idempotencyKey: string,
  ): Promise<AppResult<{ helpRequestId: string; status: HelpRequestStatus }>>;
  listActive(): Promise<AppResult<HelpRequestSummary[]>>;
  /** Every request, whatever its status, ordered by day and then creation. */
  listByDay(range: HelpRequestRange): Promise<AppResult<DayHelpRequest[]>>;
}

export class RequestHelp implements UseCase<
  { occurrenceId: string },
  { helpRequestId: string; status: HelpRequestStatus }
> {
  constructor(private readonly deps: { help: HelpGateway; keys: IdempotencyKeyFactory }) {}

  execute(input: { occurrenceId: string }) {
    return this.deps.help.request(input.occurrenceId, this.deps.keys.create());
  }
}

/** A caller that retries the same answer passes the same `idempotencyKey` again. */
export class AnswerHelpRequest implements UseCase<
  { helpRequestId: string; answer: HelpAnswer; idempotencyKey?: string | undefined },
  { helpRequestId: string; status: HelpRequestStatus }
> {
  constructor(private readonly deps: { help: HelpGateway; keys: IdempotencyKeyFactory }) {}

  execute(input: {
    helpRequestId: string;
    answer: HelpAnswer;
    idempotencyKey?: string | undefined;
  }) {
    return this.deps.help.answer(
      input.helpRequestId,
      input.answer,
      input.idempotencyKey ?? this.deps.keys.create(),
    );
  }
}

export class ListOpenHelpRequests implements UseCase<void, HelpRequestSummary[]> {
  constructor(private readonly help: HelpGateway) {}

  async execute() {
    return this.help.listActive();
  }
}

function isIsoDate(value: string): boolean {
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export class ListHelpRequestsByDay implements UseCase<HelpRequestRange, DayHelpRequest[]> {
  constructor(private readonly help: HelpGateway) {}

  async execute(input: HelpRequestRange) {
    if (!isIsoDate(input.from) || !isIsoDate(input.to) || input.from > input.to) {
      return fail(appError('INVALID_DATE_RANGE', 'The date range is invalid'));
    }
    return this.help.listByDay(input);
  }
}
