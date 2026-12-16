import { describe, expect, it } from 'vitest';
import {
  canGeneratePreparationTasks,
  createSchoolEvent,
  upcomingSchoolEvents,
  updateSchoolEvent,
  type SchoolEvent,
} from '.';

const event: SchoolEvent = {
  id: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f501',
  familyId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f502',
  childId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f503',
  type: 'EXAM',
  title: 'Prova de matemática',
  day: '2026-12-18',
};

describe('School events (RN-46 to RN-48)', () => {
  it('validates type, title and date with optional time', () => {
    expect(createSchoolEvent(event).success).toBe(true);
    expect(createSchoolEvent({ ...event, startTime: '08:00' }).success).toBe(true);
    expect(createSchoolEvent({ ...event, type: 'PARTY' })).toMatchObject({
      success: false,
      error: { code: 'INVALID_SCHOOL_EVENT' },
    });
    expect(updateSchoolEvent(event, { title: '' }).success).toBe(false);
    expect(updateSchoolEvent(event, { title: 'Prova final' })).toMatchObject({
      success: true,
      data: { title: 'Prova final' },
    });
  });

  it('offers preparation tasks only for exams and assignments', () => {
    expect(canGeneratePreparationTasks({ type: 'EXAM' })).toBe(true);
    expect(canGeneratePreparationTasks({ type: 'ASSIGNMENT' })).toBe(true);
    expect(canGeneratePreparationTasks({ type: 'EVENT' })).toBe(false);
  });

  it('selects events of the next days', () => {
    const events = [
      { day: '2026-12-15' },
      { day: '2026-12-16' },
      { day: '2026-12-18' },
      { day: '2026-12-19' },
    ];
    expect(upcomingSchoolEvents(events, '2026-12-16', 2)).toEqual([
      { day: '2026-12-16' },
      { day: '2026-12-18' },
    ]);
  });
});
