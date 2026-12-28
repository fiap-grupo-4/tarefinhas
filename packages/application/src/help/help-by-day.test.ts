import { describe, expect, it } from 'vitest';
import { createSampleFamily, createUseCases } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00Z') };

describe('ListHelpRequestsByDay', () => {
  async function setup() {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    const open = async (childId: string, day: string) => {
      const occurrence = sample.backend.seedOccurrence({
        taskId: sample.tasks.brushTeeth,
        childId,
        day,
      });
      const result = await useCases.help.requestHelp.execute({ occurrenceId: occurrence.id });
      if (!result.success) throw new Error(result.error.code);
      return result.data.helpRequestId;
    };
    return { ...sample, useCases, open };
  }

  it('returns one child, within the range, including resolved requests', async () => {
    const { useCases, open, children } = await setup();
    const inside = await open(children.lia, '2030-01-02');
    await open(children.lia, '2029-12-31');
    await open(children.theo, '2030-01-02');
    await useCases.help.answerHelpRequest.execute({ helpRequestId: inside, answer: 'RESOLVED' });

    const result = await useCases.help.listHelpRequestsByDay.execute({
      childId: children.lia,
      from: '2030-01-01',
      to: '2030-01-07',
    });
    expect(result.success && result.data).toEqual([
      expect.objectContaining({
        id: inside,
        day: '2030-01-02',
        status: 'RESOLVED',
        childNickname: 'Lia',
        taskTitle: 'Escovar os dentes',
      }),
    ]);
  });

  it('rejects malformed or reversed ranges', async () => {
    const { useCases, children } = await setup();
    for (const [from, to] of [
      ['2030-01-07', '2030-01-01'],
      ['07/01/2030', '2030-01-07'],
      ['2030-02-30', '2030-03-01'],
    ] as const) {
      expect(
        await useCases.help.listHelpRequestsByDay.execute({ childId: children.lia, from, to }),
      ).toMatchObject({ success: false, error: { code: 'INVALID_DATE_RANGE' } });
    }
  });
});
