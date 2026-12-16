import { ok, type HelpAnswer, type HelpRequestStatus } from '@app/domain';
import type { AppResult, IdempotencyKeyFactory, UseCase } from '../shared';

export interface HelpRequestSummary {
  id: string;
  occurrenceId: string;
  childId: string;
  childNickname: string;
  taskTitle: string;
  status: HelpRequestStatus;
  createdAt: string;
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
  listActive(): Promise<HelpRequestSummary[]>;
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

export class AnswerHelpRequest implements UseCase<
  { helpRequestId: string; answer: HelpAnswer },
  { helpRequestId: string; status: HelpRequestStatus }
> {
  constructor(private readonly deps: { help: HelpGateway; keys: IdempotencyKeyFactory }) {}

  execute(input: { helpRequestId: string; answer: HelpAnswer }) {
    return this.deps.help.answer(input.helpRequestId, input.answer, this.deps.keys.create());
  }
}

export class ListOpenHelpRequests implements UseCase<void, HelpRequestSummary[]> {
  constructor(private readonly help: HelpGateway) {}

  async execute() {
    return ok(await this.help.listActive());
  }
}
