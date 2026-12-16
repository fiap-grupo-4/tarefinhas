import { createRedemptionDebit, createRedemptionRefund, type LedgerEntry } from '../gamification';
import { DomainError, fail, ok, type Result } from '../shared';
import type { Reward } from './reward';

export const redemptionStatuses = ['REQUESTED', 'DELIVERED', 'CANCELLED'] as const;
export type RedemptionStatus = (typeof redemptionStatuses)[number];

export interface Redemption {
  id: string;
  rewardId: string;
  childId: string;
  familyId: string;
  status: RedemptionStatus;
  costSnapshot: number;
  titleSnapshot: string;
}

export function requestRedemption(input: {
  id: string;
  reward: Reward;
  childId: string;
  balance: number;
}): Result<{ redemption: Redemption; debit: LedgerEntry }, DomainError> {
  if (input.reward.archived) {
    return fail(new DomainError('REWARD_ARCHIVED', 'This experience is no longer available'));
  }
  const debit = createRedemptionDebit({
    childId: input.childId,
    redemptionId: input.id,
    cost: input.reward.cost,
    balance: input.balance,
  });
  if (!debit.success) return debit;
  return ok({
    redemption: {
      id: input.id,
      rewardId: input.reward.id,
      childId: input.childId,
      familyId: input.reward.familyId,
      status: 'REQUESTED',
      costSnapshot: input.reward.cost,
      titleSnapshot: input.reward.title,
    },
    debit: debit.data,
  });
}

function ensureRequested(redemption: Redemption): Result<void, DomainError> {
  return redemption.status === 'REQUESTED'
    ? ok(undefined)
    : fail(
        new DomainError(
          'INVALID_REDEMPTION_TRANSITION',
          `Redemption is already ${redemption.status}`,
          { status: redemption.status },
        ),
      );
}

export function deliverRedemption(redemption: Redemption): Result<Redemption, DomainError> {
  const valid = ensureRequested(redemption);
  return valid.success ? ok({ ...redemption, status: 'DELIVERED' }) : valid;
}

export function cancelRedemption(
  redemption: Redemption,
): Result<{ redemption: Redemption; refund: LedgerEntry }, DomainError> {
  const valid = ensureRequested(redemption);
  if (!valid.success) return valid;
  return ok({
    redemption: { ...redemption, status: 'CANCELLED' },
    refund: createRedemptionRefund({
      childId: redemption.childId,
      redemptionId: redemption.id,
      cost: redemption.costSnapshot,
    }),
  });
}

export function pointsMissingFor(reward: Pick<Reward, 'cost'>, balance: number): number {
  return Math.max(0, reward.cost - balance);
}
