import { archiveChild, createChild, ok, fail, updateChild, type Child } from '@app/domain';
import { appError, fromDomain, type AppResult, type IdGenerator, type UseCase } from '../shared';

export interface ChildRepository {
  list(options?: { includeArchived?: boolean }): Promise<AppResult<Child[]>>;
  get(id: string): Promise<AppResult<Child | undefined>>;
  save(child: Child): Promise<AppResult<void>>;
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
    const saved = await this.deps.children.save(child.data);
    return saved.success ? child : saved;
  }
}

export class UpdateChild implements UseCase<
  { childId: string; changes: Partial<RegisterChildInput> },
  Child
> {
  constructor(private readonly children: ChildRepository) {}

  async execute(input: { childId: string; changes: Partial<RegisterChildInput> }) {
    const found = await this.children.get(input.childId);
    if (!found.success) return found;
    const current = found.data;
    if (!current) return fail(appError('NOT_FOUND', 'Child not found'));
    const { familyId: _familyId, ...changes } = input.changes;
    const updated = fromDomain(updateChild(current, changes));
    if (!updated.success) return updated;
    const saved = await this.children.save(updated.data);
    return saved.success ? updated : saved;
  }
}

export class ArchiveChild implements UseCase<{ childId: string }, Child> {
  constructor(private readonly children: ChildRepository) {}

  async execute(input: { childId: string }) {
    const found = await this.children.get(input.childId);
    if (!found.success) return found;
    if (!found.data) return fail(appError('NOT_FOUND', 'Child not found'));
    const archived = archiveChild(found.data);
    const saved = await this.children.save(archived);
    return saved.success ? ok(archived) : saved;
  }
}

export class ListChildren implements UseCase<{ includeArchived?: boolean }, Child[]> {
  constructor(private readonly children: ChildRepository) {}

  async execute(input: { includeArchived?: boolean } = {}) {
    return this.children.list(input);
  }
}
