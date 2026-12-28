import { createSchoolEvent, fail, updateSchoolEvent, type SchoolEvent } from '@app/domain';
import { appError, fromDomain, type AppResult, type IdGenerator, type UseCase } from '../shared';

export interface SchoolEventRepository {
  list(options: {
    childId?: string | undefined;
    from: string;
    to: string;
  }): Promise<AppResult<SchoolEvent[]>>;
  get(id: string): Promise<AppResult<SchoolEvent | undefined>>;
  save(event: SchoolEvent): Promise<AppResult<void>>;
  delete(id: string): Promise<AppResult<void>>;
}

type SchoolEventInput = Omit<SchoolEvent, 'id' | 'familyId'>;

export class CreateSchoolEvent implements UseCase<
  { familyId: string; event: SchoolEventInput },
  SchoolEvent
> {
  constructor(private readonly deps: { events: SchoolEventRepository; ids: IdGenerator }) {}

  async execute(input: { familyId: string; event: SchoolEventInput }) {
    const event = fromDomain(
      createSchoolEvent({ ...input.event, id: this.deps.ids.next(), familyId: input.familyId }),
    );
    if (!event.success) return event;
    const saved = await this.deps.events.save(event.data);
    return saved.success ? event : saved;
  }
}

export class UpdateSchoolEvent implements UseCase<
  { eventId: string; changes: Partial<SchoolEventInput> },
  SchoolEvent
> {
  constructor(private readonly events: SchoolEventRepository) {}

  async execute(input: { eventId: string; changes: Partial<SchoolEventInput> }) {
    const found = await this.events.get(input.eventId);
    if (!found.success) return found;
    if (!found.data) return fail(appError('NOT_FOUND', 'School event not found'));
    const event = fromDomain(updateSchoolEvent(found.data, input.changes));
    if (!event.success) return event;
    const saved = await this.events.save(event.data);
    return saved.success ? event : saved;
  }
}

export class DeleteSchoolEvent implements UseCase<{ eventId: string }, void> {
  constructor(private readonly events: SchoolEventRepository) {}

  async execute(input: { eventId: string }) {
    const found = await this.events.get(input.eventId);
    if (!found.success) return found;
    if (!found.data) return fail(appError('NOT_FOUND', 'School event not found'));
    return this.events.delete(input.eventId);
  }
}

export class ListSchoolEvents implements UseCase<
  { childId?: string | undefined; from: string; to: string },
  SchoolEvent[]
> {
  constructor(private readonly events: SchoolEventRepository) {}

  async execute(input: { childId?: string | undefined; from: string; to: string }) {
    return this.events.list(input);
  }
}
