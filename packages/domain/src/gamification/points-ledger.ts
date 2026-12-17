import { DomainError, fail, ok, type Result } from '../shared';
import { creditsPoints, type OccurrenceStatus } from '../tasks';

export const ledgerReasons = ['CREDIT_APPROVAL', 'DEBIT_REDEMPTION', 'REFUND_REDEMPTION'] as const;
export type LedgerReason = (typeof ledgerReasons)[number];

export interface LedgerEntry {
  childId: string;
  amount: number;
  reason: LedgerReason;
  referenceId: string;
}

export function balanceOf(entries: readonly Pick<LedgerEntry, 'amount'>[]): number {
  return entries.reduce((total, entry) => total + entry.amount, 0);
}

export function pointsEffectOfTransition(input: {
  childId: string;
  occurrenceId: string;
  from: OccurrenceStatus;
  to: OccurrenceStatus;
  pointsSnapshot: number;
}): LedgerEntry | null {
  if (!creditsPoints(input.from, input.to)) return null;
  return {
    childId: input.childId,
    amount: Math.max(0, input.pointsSnapshot),
    reason: 'CREDIT_APPROVAL',
    referenceId: input.occurrenceId,
  };
}

export function createRedemptionDebit(input: {
  childId: string;
  redemptionId: string;
  cost: number;
  balance: number;
}): Result<LedgerEntry, DomainError> {
  if (!Number.isInteger(input.cost) || input.cost <= 0) {
    return fail(new DomainError('INVALID_LEDGER_ENTRY', 'Cost must be a positive integer'));
  }
  if (input.balance < input.cost) {
    return fail(
      new DomainError('INSUFFICIENT_BALANCE', 'Balance is not enough for this redemption', {
        balance: input.balance,
        cost: input.cost,
        missing: input.cost - input.balance,
      }),
    );
  }
  return ok({
    childId: input.childId,
    amount: -input.cost,
    reason: 'DEBIT_REDEMPTION',
    referenceId: input.redemptionId,
  });
}

export function createRedemptionRefund(input: {
  childId: string;
  redemptionId: string;
  cost: number;
}): LedgerEntry {
  return {
    childId: input.childId,
    amount: input.cost,
    reason: 'REFUND_REDEMPTION',
    referenceId: input.redemptionId,
  };
}
