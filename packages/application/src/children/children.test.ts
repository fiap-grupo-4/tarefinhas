import { describe, expect, it } from 'vitest';
import { createUseCases, createSampleFamily } from '../testing';

function setup() {
  const sample = createSampleFamily({ clock: { now: () => new Date('2030-01-05T09:00:00') } });
  return { ...sample, useCases: createUseCases(sample.backend) };
}

describe('RegisterChild', () => {
  it('creates a child and validates the input', async () => {
    const { useCases, familyId } = setup();
    const created = await useCases.children.registerChild.execute({
      familyId,
      nickname: 'Bia',
      avatar: 'cat',
      schoolStage: 'ELEMENTARY_1',
    });
    expect(created.success && created.data.nickname).toBe('Bia');
    const invalid = await useCases.children.registerChild.execute({
      familyId,
      nickname: '',
      avatar: 'cat',
      schoolStage: 'ELEMENTARY_1',
    });
    expect(invalid.success).toBe(false);
  });
});

describe('UpdateChild and ArchiveChild', () => {
  it('updates fields and reports missing children', async () => {
    const { useCases, children } = setup();
    const updated = await useCases.children.updateChild.execute({
      childId: children.lia,
      changes: { nickname: 'Lia Maria' },
    });
    expect(updated.success && updated.data.nickname).toBe('Lia Maria');
    const missing = await useCases.children.updateChild.execute({
      childId: 'missing',
      changes: {},
    });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
    const invalid = await useCases.children.updateChild.execute({
      childId: children.lia,
      changes: { nickname: '' },
    });
    expect(invalid.success).toBe(false);
  });

  it('archives children and hides them from the default list', async () => {
    const { useCases, children } = setup();
    const archived = await useCases.children.archiveChild.execute({ childId: children.theo });
    expect(archived.success && archived.data.archived).toBe(true);
    const listed = await useCases.children.listChildren.execute({});
    expect(listed.success && listed.data.map((child) => child.id)).toEqual([children.lia]);
    const all = await useCases.children.listChildren.execute({ includeArchived: true });
    expect(all.success && all.data.length).toBe(2);
    const missing = await useCases.children.archiveChild.execute({ childId: 'missing' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });
});
