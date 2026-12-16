import { randomUUID } from 'node:crypto';
import {
  cancelRedemption,
  deliverRedemption,
  DomainError,
  fail,
  ok,
  requestRedemption,
  type RedemptionStatus,
  type Result,
} from '@app/domain';
import type { ChildContext, GuardianContext } from '../../../shared/actor';
import type { Clock } from '../../../shared/clock';
import type { UnitOfWork } from '../../../shared/db';
import type { EventPublisher } from '../../../shared/events';
import type { GamificationRepository } from '../../gamification';
import type { StoreRepository } from '../repositories/store-repository';

export interface StoreRepositories {
  store: StoreRepository;
  gamification: GamificationRepository;
}

export interface RedemptionResult {
  redemptionId: string;
  status: RedemptionStatus;
  balance: number;
}

const notFound = () => fail(new DomainError('NOT_FOUND', 'Redemption not found'));

export function createStoreUseCases(deps: {
  uow: UnitOfWork<StoreRepositories>;
  clock: Clock;
  events: EventPublisher;
  newId?: () => string;
}) {
  const newId = deps.newId ?? randomUUID;

  return {
    async requestRedemption(
      child: ChildContext,
      rewardId: string,
    ): Promise<Result<RedemptionResult, DomainError>> {
      const result = await deps.uow.transaction(async ({ store, gamification }) => {
        const reward = await store.findReward(rewardId);
        if (!reward || reward.familyId !== child.familyId) {
          return fail(new DomainError('NOT_FOUND', 'Experience not found'));
        }
        await gamification.lockChild(child.childId);
        const balance = await gamification.balanceOf(child.childId);
        const requested = requestRedemption({
          id: newId(),
          reward,
          childId: child.childId,
          balance,
        });
        if (!requested.success) return requested;
        await store.insertRedemption(requested.data.redemption);
        await gamification.insertLedgerEntry({ ...requested.data.debit, familyId: child.familyId });
        return ok({
          redemptionId: requested.data.redemption.id,
          status: requested.data.redemption.status,
          balance: balance + requested.data.debit.amount,
        });
      });
      if (result.success) {
        await deps.events.publish('RedemptionRequested', {
          familyId: child.familyId,
          childId: child.childId,
          redemptionId: result.data.redemptionId,
        });
      }
      return result;
    },

    deliver(
      guardian: GuardianContext,
      redemptionId: string,
    ): Promise<Result<RedemptionResult, DomainError>> {
      return deps.uow.transaction(async ({ store, gamification }) => {
        const redemption = await store.findRedemption(redemptionId, { forUpdate: true });
        if (!redemption || redemption.familyId !== guardian.familyId) return notFound();
        const delivered = deliverRedemption(redemption);
        if (!delivered.success) return delivered;
        await store.resolveRedemption({
          id: redemption.id,
          status: 'DELIVERED',
          resolvedBy: guardian.guardianId,
          resolvedAt: deps.clock.now(),
        });
        return ok({
          redemptionId: redemption.id,
          status: 'DELIVERED' as const,
          balance: await gamification.balanceOf(redemption.childId),
        });
      });
    },

    async cancel(
      guardian: GuardianContext,
      redemptionId: string,
    ): Promise<Result<RedemptionResult, DomainError>> {
      const result = await deps.uow.transaction(async ({ store, gamification }) => {
        const redemption = await store.findRedemption(redemptionId, { forUpdate: true });
        if (!redemption || redemption.familyId !== guardian.familyId) return notFound();
        const cancelled = cancelRedemption(redemption);
        if (!cancelled.success) return cancelled;
        await store.resolveRedemption({
          id: redemption.id,
          status: 'CANCELLED',
          resolvedBy: guardian.guardianId,
          resolvedAt: deps.clock.now(),
        });
        await gamification.insertLedgerEntry({
          ...cancelled.data.refund,
          familyId: guardian.familyId,
        });
        return ok({
          redemptionId: redemption.id,
          childId: redemption.childId,
          status: 'CANCELLED' as const,
          balance: await gamification.balanceOf(redemption.childId),
        });
      });
      if (!result.success) return result;
      const { childId, ...data } = result.data;
      await deps.events.publish('RedemptionCancelled', {
        familyId: guardian.familyId,
        childId,
        redemptionId: data.redemptionId,
      });
      return ok(data);
    },
  };
}

export type StoreUseCases = ReturnType<typeof createStoreUseCases>;
