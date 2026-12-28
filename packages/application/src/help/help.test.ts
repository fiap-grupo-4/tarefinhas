import { describe, expect, it } from 'vitest';
import { createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

describe('Help requests', () => {
  it('opens, lists, answers and blocks a second open request', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    sample.backend.activeChildId = sample.children.lia;
    const occurrence = [...sample.backend.occurrences.values()].find(
      (entry) => entry.taskId === sample.tasks.brushTeeth && entry.childId === sample.children.lia,
    );
    const occurrenceId = occurrence?.id ?? '';

    const opened = await useCases.help.requestHelp.execute({ occurrenceId });
    expect(opened.success && opened.data.status).toBe('OPEN');
    const helpRequestId = opened.success ? opened.data.helpRequestId : '';

    const second = await useCases.help.requestHelp.execute({ occurrenceId });
    expect(second.success ? undefined : second.error.code).toBe('HELP_REQUEST_ALREADY_OPEN');

    const active = await useCases.help.listOpenHelpRequests.execute();
    expect(active.success && active.data.map((item) => item.id)).toContain(helpRequestId);

    const onTheWay = await useCases.help.answerHelpRequest.execute({
      helpRequestId,
      answer: 'ON_THE_WAY',
    });
    expect(onTheWay.success && onTheWay.data.status).toBe('ON_THE_WAY');
    const resolved = await useCases.help.answerHelpRequest.execute({
      helpRequestId,
      answer: 'RESOLVED',
    });
    expect(resolved.success && resolved.data.status).toBe('RESOLVED');

    const after = await useCases.help.listOpenHelpRequests.execute();
    expect(after.success && after.data.some((item) => item.id === helpRequestId)).toBe(false);

    const missing = await useCases.help.answerHelpRequest.execute({
      helpRequestId: 'missing',
      answer: 'RESOLVED',
    });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });

  it('sends the idempotency key the caller gives when answering', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    sample.backend.activeChildId = sample.children.lia;
    const occurrence = [...sample.backend.occurrences.values()].find(
      (entry) => entry.taskId === sample.tasks.brushTeeth && entry.childId === sample.children.lia,
    );
    const opened = await useCases.help.requestHelp.execute({ occurrenceId: occurrence?.id ?? '' });
    const helpRequestId = opened.success ? opened.data.helpRequestId : '';

    const sentKeys: string[] = [];
    const answer = sample.backend.help.answer;
    sample.backend.help.answer = (id, value, key) => {
      sentKeys.push(key);
      return answer(id, value, key);
    };
    await useCases.help.answerHelpRequest.execute({
      helpRequestId,
      answer: 'ON_THE_WAY',
      idempotencyKey: 'answer-once',
    });
    await useCases.help.answerHelpRequest.execute({
      helpRequestId,
      answer: 'ON_THE_WAY',
      idempotencyKey: 'answer-once',
    });

    expect(sentKeys).toEqual(['answer-once', 'answer-once']);
  });

  it('does not allow help on finished occurrences', async () => {
    const sample = createSampleFamily({ clock });
    const useCases = createUseCases(sample.backend);
    sample.backend.activeChildId = sample.children.lia;
    const occurrence = sample.backend.seedOccurrence({
      taskId: sample.tasks.brushTeeth,
      childId: sample.children.lia,
      status: 'APPROVED',
    });
    const result = await useCases.help.requestHelp.execute({ occurrenceId: occurrence.id });
    expect(result.success ? undefined : result.error.code).toBe('HELP_NOT_ALLOWED');
  });
});
