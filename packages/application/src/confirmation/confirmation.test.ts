import { describe, expect, it } from 'vitest';
import { createUseCases, type UseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

function setup() {
  const sample = createSampleFamily({ clock });
  return { ...sample, useCases: createUseCases(sample.backend) };
}

async function submitForGuardian(
  useCases: UseCases,
  backend: ReturnType<typeof createSampleFamily>['backend'],
  taskId: string,
  childId: string,
) {
  backend.activeChildId = childId;
  const occurrence = [...backend.occurrences.values()].find(
    (entry) => entry.taskId === taskId && entry.childId === childId && entry.status === 'PENDING',
  );
  const id = occurrence?.id ?? '';
  await useCases.tasks.startOccurrence.execute({ occurrenceId: id });
  for (let position = 1; position <= 3; position += 1) {
    await useCases.tasks.completeStep.execute({ occurrenceId: id, position });
  }
  await useCases.tasks.submitOccurrence.execute({ occurrenceId: id });
  return id;
}

describe('Confirmation queue', () => {
  it('lists submitted occurrences and approves them with credit', async () => {
    const { useCases, backend, tasks, children } = setup();
    const occurrenceId = await submitForGuardian(useCases, backend, tasks.homework, children.lia);
    const queue = await useCases.confirmation.getConfirmationQueue.execute({});
    expect(queue.success && queue.data.map((item) => item.occurrenceId)).toContain(occurrenceId);

    const decision = await useCases.confirmation.approveOccurrences.execute({
      occurrenceIds: [occurrenceId],
    });
    expect(decision.success && decision.data).toEqual([{ occurrenceId, outcome: 'APPROVED' }]);
    expect(backend.balance(children.lia)).toBe(15);

    const again = await useCases.confirmation.approveOccurrences.execute({
      occurrenceIds: [occurrenceId],
    });
    expect(again.success && again.data[0]?.outcome).toBe('ALREADY_HANDLED');
  });

  it('approves in batch and returns per-item results', async () => {
    const { useCases, backend, tasks, children } = setup();
    const first = await submitForGuardian(useCases, backend, tasks.homework, children.lia);
    const second = await submitForGuardian(useCases, backend, tasks.homework, children.theo);
    const batch = await useCases.confirmation.approveOccurrences.execute({
      occurrenceIds: [first, second, 'missing'],
    });
    const outcomes = new Map(
      batch.success ? batch.data.map((item) => [item.occurrenceId, item.outcome]) : [],
    );
    expect(outcomes.get(first)).toBe('APPROVED');
    expect(outcomes.get(second)).toBe('APPROVED');
    expect(outcomes.get('missing')).toBe('FAILED');

    const none = await useCases.confirmation.approveOccurrences.execute({ occurrenceIds: [] });
    expect(none.success ? undefined : none.error.code).toBe('VALIDATION_ERROR');
  });

  it('sends the idempotency key the caller gives, so a retry of the same action reuses it', async () => {
    const { useCases, backend, tasks, children } = setup();
    const occurrenceId = await submitForGuardian(useCases, backend, tasks.homework, children.lia);
    const batchKeys: string[] = [];
    const approveBatch = backend.confirmations.approveBatch;
    backend.confirmations.approveBatch = (ids, key) => {
      batchKeys.push(key);
      return approveBatch(ids, key);
    };
    // The in-memory batch decides each item itself, so the batch runs before the single-decide spy.
    await useCases.confirmation.approveOccurrences.execute({
      occurrenceIds: [occurrenceId, 'other'],
      idempotencyKey: 'approve-batch',
    });

    const singleKeys: string[] = [];
    const decide = backend.confirmations.decide;
    backend.confirmations.decide = (input, key) => {
      singleKeys.push(key);
      return decide(input, key);
    };
    const returned = await useCases.confirmation.returnOccurrence.execute({
      occurrenceId,
      message: 'Refaz',
      idempotencyKey: 'return-once',
    });
    expect(returned.success).toBe(false);
    await useCases.confirmation.approveOccurrences.execute({
      occurrenceIds: [occurrenceId],
      idempotencyKey: 'approve-once',
    });
    await useCases.confirmation.approveOccurrences.execute({
      occurrenceIds: [occurrenceId],
      idempotencyKey: 'approve-once',
    });

    expect(batchKeys).toEqual(['approve-batch']);
    expect(singleKeys).toEqual(['return-once', 'approve-once', 'approve-once']);
  });

  it('sends the batch ids in a fixed order, so the same selection has the same body', async () => {
    const { useCases, backend, tasks, children } = setup();
    const first = await submitForGuardian(useCases, backend, tasks.homework, children.lia);
    const second = await submitForGuardian(useCases, backend, tasks.homework, children.theo);
    const sent: string[][] = [];
    const approveBatch = backend.confirmations.approveBatch;
    backend.confirmations.approveBatch = (ids, key) => {
      sent.push(ids);
      return approveBatch(ids, key);
    };
    await useCases.confirmation.approveOccurrences.execute({ occurrenceIds: [second, first] });
    await useCases.confirmation.approveOccurrences.execute({ occurrenceIds: [first, second] });
    expect(sent[0]).toEqual([first, second].sort());
    expect(sent[1]).toEqual(sent[0]);
  });

  it('requires a message to return an occurrence', async () => {
    const { useCases, backend, tasks, children } = setup();
    const occurrenceId = await submitForGuardian(useCases, backend, tasks.homework, children.lia);
    const empty = await useCases.confirmation.returnOccurrence.execute({
      occurrenceId,
      message: '  ',
    });
    expect(empty.success).toBe(false);
    const returned = await useCases.confirmation.returnOccurrence.execute({
      occurrenceId,
      message: 'Refaz a questão 2',
    });
    expect(returned.success && returned.data.status).toBe('RETURNED');
    expect(backend.balance(children.lia)).toBe(0);
  });

  it('lists the approval history', async () => {
    const { useCases, backend, tasks, children } = setup();
    const occurrenceId = await submitForGuardian(useCases, backend, tasks.homework, children.lia);
    await useCases.confirmation.approveOccurrences.execute({ occurrenceIds: [occurrenceId] });
    const history = await useCases.confirmation.getApprovalHistory.execute({
      childId: children.lia,
    });
    expect(history.success && history.data[0]?.decision).toBe('APPROVE');
    expect(history.success && history.data[0]?.guardianName).toBe('Ana');
  });
});
