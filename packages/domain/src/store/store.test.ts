import { describe, expect, it } from 'vitest';
import {
  archiveReward,
  cancelRedemption,
  createReward,
  deliverRedemption,
  pointsMissingFor,
  requestRedemption,
  updateReward,
  type Reward,
} from '.';

const reward: Reward = {
  id: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f401',
  familyId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f402',
  title: 'Escolher o filme',
  icon: 'film',
  cost: 80,
  archived: false,
};

describe('Rewards (RN-38, RN-41)', () => {
  it('requires a positive integer cost', () => {
    expect(createReward(reward).success).toBe(true);
    expect(createReward({ ...reward, cost: 0 })).toMatchObject({
      success: false,
      error: { code: 'INVALID_REWARD' },
    });
    expect(updateReward(reward, { cost: 1.5 }).success).toBe(false);
    expect(updateReward(reward, { cost: 90 })).toMatchObject({ success: true, data: { cost: 90 } });
  });

  it('archived rewards cannot be redeemed', () => {
    expect(
      requestRedemption({ id: 'r', reward: archiveReward(reward), childId: 'c', balance: 100 }),
    ).toMatchObject({
      success: false,
      error: { code: 'REWARD_ARCHIVED' },
    });
  });
});

describe('Redemptions (RN-39, RN-40)', () => {
  it('debits on request when the balance is enough', () => {
    expect(requestRedemption({ id: 'r', reward, childId: 'c', balance: 100 })).toMatchObject({
      success: true,
      data: {
        redemption: { status: 'REQUESTED', costSnapshot: 80 },
        debit: { amount: -80, reason: 'DEBIT_REDEMPTION', referenceId: 'r' },
      },
    });
  });

  it('reports how many points are missing', () => {
    expect(requestRedemption({ id: 'r', reward, childId: 'c', balance: 65 })).toMatchObject({
      success: false,
      error: { code: 'INSUFFICIENT_BALANCE', details: { missing: 15 } },
    });
    expect(pointsMissingFor(reward, 65)).toBe(15);
    expect(pointsMissingFor(reward, 100)).toBe(0);
  });

  it('refunds everything on cancel and only once', () => {
    const requested = requestRedemption({ id: 'r', reward, childId: 'c', balance: 100 });
    if (!requested.success) throw requested.error;
    const cancelled = cancelRedemption(requested.data.redemption);
    expect(cancelled).toMatchObject({
      success: true,
      data: {
        redemption: { status: 'CANCELLED' },
        refund: { amount: 80, reason: 'REFUND_REDEMPTION' },
      },
    });
    if (!cancelled.success) return;
    expect(cancelRedemption(cancelled.data.redemption)).toMatchObject({
      success: false,
      error: { code: 'INVALID_REDEMPTION_TRANSITION' },
    });
    expect(deliverRedemption(cancelled.data.redemption).success).toBe(false);
  });

  it('delivers requested redemptions', () => {
    const requested = requestRedemption({ id: 'r', reward, childId: 'c', balance: 100 });
    if (!requested.success) throw requested.error;
    expect(deliverRedemption(requested.data.redemption)).toMatchObject({
      success: true,
      data: { status: 'DELIVERED' },
    });
  });
});
