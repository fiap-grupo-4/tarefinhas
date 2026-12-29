import { describe, expect, it } from 'vitest';
import { fail, ok } from '@app/domain';
import { appError } from '../shared';
import { createUseCases, createSampleFamily } from '../testing';

const clock = { now: () => new Date('2030-01-05T09:00:00') };

function setup() {
  const sample = createSampleFamily({ clock });
  return { ...sample, useCases: createUseCases(sample.backend) };
}

function credit(
  backend: ReturnType<typeof createSampleFamily>['backend'],
  childId: string,
  amount: number,
) {
  backend.ledger.push({ childId, amount, reason: 'CREDIT_APPROVAL', referenceId: backend.uuid() });
}

describe('Reward management', () => {
  it('creates, updates, archives and lists rewards', async () => {
    const { useCases, familyId } = setup();
    const created = await useCases.store.createReward.execute({
      familyId,
      reward: { title: 'Piquenique', icon: 'sun', cost: 20 },
    });
    expect(created.success && created.data.title).toBe('Piquenique');
    const invalid = await useCases.store.createReward.execute({
      familyId,
      reward: { title: '', icon: 'sun', cost: 20 },
    });
    expect(invalid.success).toBe(false);

    const id = created.success ? created.data.id : '';
    await useCases.store.updateReward.execute({ rewardId: id, changes: { cost: 25 } });
    const missing = await useCases.store.updateReward.execute({ rewardId: 'missing', changes: {} });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');

    const shelf = await useCases.store.listRewards.execute({});
    expect(
      shelf.success && shelf.data.items.some((item) => item.id === id && item.cost === 25),
    ).toBe(true);

    await useCases.store.archiveReward.execute({ rewardId: id });
    const after = await useCases.store.listRewards.execute({});
    expect(after.success && after.data.items.some((item) => item.id === id)).toBe(false);
  });
});

describe('Redemptions', () => {
  it('reports the missing points when the balance is not enough', async () => {
    const { useCases, children, rewardId } = setup();
    const result = await useCases.store.requestRedemption.execute({
      childId: children.lia,
      rewardId,
    });
    expect(result.success ? undefined : result.error.code).toBe('INSUFFICIENT_BALANCE');
    expect(result.success ? undefined : (result.error.details as { missing: number }).missing).toBe(
      30,
    );
  });

  it('rejects archived rewards', async () => {
    const { useCases, children, rewardId, backend } = setup();
    credit(backend, children.lia, 50);
    await useCases.store.archiveReward.execute({ rewardId });
    const result = await useCases.store.requestRedemption.execute({
      childId: children.lia,
      rewardId,
    });
    expect(result.success ? undefined : result.error.code).toBe('REWARD_ARCHIVED');
  });

  it('debits on request, delivers and refunds on cancel', async () => {
    const { useCases, children, rewardId, backend } = setup();
    backend.activeChildId = children.lia;
    credit(backend, children.lia, 80);

    const requested = await useCases.store.requestRedemption.execute({
      childId: children.lia,
      rewardId,
    });
    expect(requested.success && requested.data.status).toBe('REQUESTED');
    expect(requested.success && requested.data.balance).toBe(50);
    const firstId = requested.success ? requested.data.redemptionId : '';

    const pending = await useCases.store.listPendingRedemptions.execute();
    expect(pending.success && pending.data.map((item) => item.id)).toContain(firstId);

    const delivered = await useCases.store.deliverRedemption.execute({ redemptionId: firstId });
    expect(delivered.success && delivered.data.status).toBe('DELIVERED');

    const second = await useCases.store.requestRedemption.execute({
      childId: children.lia,
      rewardId,
    });
    const secondId = second.success ? second.data.redemptionId : '';
    const cancelled = await useCases.store.cancelRedemption.execute({ redemptionId: secondId });
    expect(cancelled.success && cancelled.data.status).toBe('CANCELLED');
    expect(backend.balance(children.lia)).toBe(50);

    const missing = await useCases.store.cancelRedemption.execute({ redemptionId: 'missing' });
    expect(missing.success ? undefined : missing.error.code).toBe('NOT_FOUND');
  });
});

describe('Retrying a redemption command', () => {
  function recordingGateway(outcomes: string[]) {
    const keys: string[] = [];
    const sample = setup();
    const answer = async (redemptionId: string, key: string) => {
      keys.push(key);
      const code = outcomes.shift();
      return code
        ? fail(appError(code, 'failed'))
        : ok({ redemptionId, status: 'DELIVERED' as const, balance: 0 });
    };
    sample.backend.redemptionGateway.deliver = answer;
    sample.backend.redemptionGateway.cancel = answer;
    return { ...sample, useCases: createUseCases(sample.backend), keys };
  }

  it('reuses the key while the outcome is unknown', async () => {
    const { useCases, keys } = recordingGateway(['NETWORK_ERROR', 'IDEMPOTENCY_CONFLICT']);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await useCases.store.deliverRedemption.execute({ redemptionId: 'r1' });
    }
    expect(new Set(keys).size).toBe(1);
  });

  it('uses a new key after a definitive answer and for another redemption', async () => {
    const { useCases, keys } = recordingGateway(['INVALID_REDEMPTION_TRANSITION', 'NETWORK_ERROR']);
    await useCases.store.cancelRedemption.execute({ redemptionId: 'r1' });
    await useCases.store.cancelRedemption.execute({ redemptionId: 'r1' });
    await useCases.store.cancelRedemption.execute({ redemptionId: 'r2' });
    expect(new Set(keys).size).toBe(3);
  });
});
