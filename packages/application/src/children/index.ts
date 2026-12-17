import { archiveChild, createChild, ok, fail, updateChild, type Child } from '@app/domain';
import { appError, fromDomain, type IdGenerator, type UseCase } from '../shared';

export interface ChildRepository {
  list(options?: { includeArchived?: boolean }): Promise<Child[]>;
  get(id: string): Promise<Child | undefined>;
  save(child: Child): Promise<void>;
}

export interface RegisterChildInput {
  familyId: string;
  nickname: string;
  avatar: string;
  schoolStage: string;
}

export class RegisterChild implements UseCase<RegisterChildInput, Child> {
  constructor(private readonly deps: { children: ChildRepository; ids: IdGenerator }) {}

  async execute(input: RegisterChildInput) {
    const child = fromDomain(createChild({ ...input, id: this.deps.ids.next(), archived: false }));
    if (!child.success) return child;
    await this.deps.children.save(child.data);
    return child;
  }
}

export class UpdateChild implements UseCase<
  { childId: string; changes: Partial<RegisterChildInput> },
  Child
> {
  constructor(private readonly children: ChildRepository) {}

  async execute(input: { childId: string; changes: Partial<RegisterChildInput> }) {
    const current = await this.children.get(input.childId);
    if (!current) return fail(appError('NOT_FOUND', 'Child not found'));
    const { familyId: _familyId, ...changes } = input.changes;
    const updated = fromDomain(updateChild(current, changes));
    if (updated.success) await this.children.save(updated.data);
    return updated;
  }
}

export class ArchiveChild implements UseCase<{ childId: string }, Child> {
  constructor(private readonly children: ChildRepository) {}

  async execute(input: { childId: string }) {
    const current = await this.children.get(input.childId);
    if (!current) return fail(appError('NOT_FOUND', 'Child not found'));
    const archived = archiveChild(current);
    await this.children.save(archived);
    return ok(archived);
  }
}

export class ListChildren implements UseCase<{ includeArchived?: boolean }, Child[]> {
  constructor(private readonly children: ChildRepository) {}

  async execute(input: { includeArchived?: boolean } = {}) {
    return ok(await this.children.list(input));
  }
}
