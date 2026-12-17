import { describe, expect, it } from 'vitest';
import { createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

function setup() {
  const sample = createSampleFamily({ clock });
  return { ...sample, useCases: createUseCases(sample.backend) };
}

describe('School events', () => {
  it('creates, lists by period, updates and deletes events', async () => {
    const { useCases, familyId, children } = setup();
    const created = await useCases.schoolCalendar.createSchoolEvent.execute({
      familyId,
      event: {
        childId: children.theo,
        type: 'ASSIGNMENT',
        title: 'Trabalho de artes',
        day: '2030-01-10',
      },
    });
    expect(created.success && created.data.title).toBe('Trabalho de artes');
    const invalid = await useCases.schoolCalendar.createSchoolEvent.execute({
      familyId,
      event: { childId: children.theo, type: 'EXAM', title: 'Prova', day: '10/01/2030' },
    });
    expect(invalid.success).toBe(false);

    const id = created.success ? created.data.id : '';
    const listed = await useCases.schoolCalendar.listSchoolEvents.execute({
      from: '2030-01-01',
      to: '2030-01-31',
    });
    expect(listed.success && listed.data.some((event) => event.id === id)).toBe(true);
    const outside = await useCases.schoolCalendar.listSchoolEvents.execute({
      from: '2030-02-01',
      to: '2030-02-28',
    });
    expect(outside.success && outside.data.some((event) => event.id === id)).toBe(false);

    const updated = await useCases.schoolCalendar.updateSchoolEvent.execute({
      eventId: id,
      changes: { title: 'Trabalho de ciências' },
    });
    expect(updated.success && updated.data.title).toBe('Trabalho de ciências');

    expect((await useCases.schoolCalendar.deleteSchoolEvent.execute({ eventId: id })).success).toBe(
      true,
    );
    const missing = await useCases.schoolCalendar.deleteSchoolEvent.execute({ eventId: id });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });
});
