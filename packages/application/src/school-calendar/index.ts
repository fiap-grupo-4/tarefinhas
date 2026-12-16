import { createSchoolEvent, fail, ok, updateSchoolEvent, type SchoolEvent } from '@app/domain';
import { appError, fromDomain, type IdGenerator, type UseCase } from '../shared';

export interface SchoolEventRepository {
  list(options: { childId?: string | undefined; from: string; to: string }): Promise<SchoolEvent[]>;
  get(id: string): Promise<SchoolEvent | undefined>;
  save(event: SchoolEvent): Promise<void>;
  delete(id: string): Promise<void>;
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
    if (event.success) await this.deps.events.save(event.data);
    return event;
  }
}

export class UpdateSchoolEvent implements UseCase<
  { eventId: string; changes: Partial<SchoolEventInput> },
  SchoolEvent
> {
  constructor(private readonly events: SchoolEventRepository) {}

  async execute(input: { eventId: string; changes: Partial<SchoolEventInput> }) {
    const current = await this.events.get(input.eventId);
    if (!current) return fail(appError('NOT_FOUND', 'School event not found'));
    const event = fromDomain(updateSchoolEvent(current, input.changes));
    if (event.success) await this.events.save(event.data);
    return event;
  }
}

export class DeleteSchoolEvent implements UseCase<{ eventId: string }, void> {
  constructor(private readonly events: SchoolEventRepository) {}

  async execute(input: { eventId: string }) {
    const current = await this.events.get(input.eventId);
    if (!current) return fail(appError('NOT_FOUND', 'School event not found'));
    await this.events.delete(input.eventId);
    return ok(undefined);
  }
}

export class ListSchoolEvents implements UseCase<
  { childId?: string | undefined; from: string; to: string },
  SchoolEvent[]
> {
  constructor(private readonly events: SchoolEventRepository) {}

  async execute(input: { childId?: string | undefined; from: string; to: string }) {
    return ok(await this.events.list(input));
  }
}
