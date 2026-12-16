import {
  archiveReward,
  createReward,
  fail,
  ok,
  pointsMissingFor,
  updateReward,
  type RedemptionStatus,
  type Reward,
} from '@app/domain';
import {
  appError,
  fromDomain,
  type AppResult,
  type IdempotencyKeyFactory,
  type IdGenerator,
  type UseCase,
} from '../shared';

export interface RewardRepository {
  list(options?: { includeArchived?: boolean }): Promise<Reward[]>;
  get(id: string): Promise<Reward | undefined>;
  save(reward: Reward): Promise<void>;
}

export interface RedemptionSummary {
  id: string;
  rewardId: string;
  childId: string;
  childNickname: string;
  title: string;
  cost: number;
  status: RedemptionStatus;
  requestedAt: string;
}

export interface RedemptionResult {
  redemptionId: string;
  status: RedemptionStatus;
  balance: number;
}

export interface RedemptionGateway {
  request(rewardId: string, idempotencyKey: string): Promise<AppResult<RedemptionResult>>;
  deliver(redemptionId: string, idempotencyKey: string): Promise<AppResult<RedemptionResult>>;
  cancel(redemptionId: string, idempotencyKey: string): Promise<AppResult<RedemptionResult>>;
  list(options: { status?: RedemptionStatus | undefined }): Promise<RedemptionSummary[]>;
}

export interface BalanceQuery {
  balance(childId: string): Promise<number>;
}

type RewardInput = Pick<Reward, 'title' | 'icon' | 'cost'>;

export class CreateReward implements UseCase<{ familyId: string; reward: RewardInput }, Reward> {
  constructor(private readonly deps: { rewards: RewardRepository; ids: IdGenerator }) {}

  async execute(input: { familyId: string; reward: RewardInput }) {
    const reward = fromDomain(
      createReward({
        ...input.reward,
        id: this.deps.ids.next(),
        familyId: input.familyId,
        archived: false,
      }),
    );
    if (reward.success) await this.deps.rewards.save(reward.data);
    return reward;
  }
}

export class UpdateReward implements UseCase<
  { rewardId: string; changes: Partial<RewardInput> },
  Reward
> {
  constructor(private readonly rewards: RewardRepository) {}

  async execute(input: { rewardId: string; changes: Partial<RewardInput> }) {
    const current = await this.rewards.get(input.rewardId);
    if (!current) return fail(appError('NOT_FOUND', 'Experience not found'));
    const reward = fromDomain(updateReward(current, input.changes));
    if (reward.success) await this.rewards.save(reward.data);
    return reward;
  }
}

export class ArchiveReward implements UseCase<{ rewardId: string }, Reward> {
  constructor(private readonly rewards: RewardRepository) {}

  async execute(input: { rewardId: string }) {
    const current = await this.rewards.get(input.rewardId);
    if (!current) return fail(appError('NOT_FOUND', 'Experience not found'));
    const archived = archiveReward(current);
    await this.rewards.save(archived);
    return ok(archived);
  }
}

export interface StoreShelfItem extends Reward {
  pointsMissing: number;
  affordable: boolean;
}

export class ListRewards implements UseCase<
  { childId?: string | undefined; includeArchived?: boolean },
  { balance?: number; items: StoreShelfItem[] }
> {
  constructor(private readonly deps: { rewards: RewardRepository; balances: BalanceQuery }) {}

  async execute(input: { childId?: string | undefined; includeArchived?: boolean } = {}) {
    const rewards = await this.deps.rewards.list({
      includeArchived: input.includeArchived ?? false,
    });
    const balance = input.childId ? await this.deps.balances.balance(input.childId) : undefined;
    return ok({
      ...(balance === undefined ? {} : { balance }),
      items: rewards.map((reward) => {
        const pointsMissing = balance === undefined ? 0 : pointsMissingFor(reward, balance);
        return { ...reward, pointsMissing, affordable: pointsMissing === 0 };
      }),
    });
  }
}

export class RequestRedemption implements UseCase<
  { childId: string; rewardId: string },
  RedemptionResult
> {
  constructor(
    private readonly deps: {
      rewards: RewardRepository;
      balances: BalanceQuery;
      redemptions: RedemptionGateway;
      keys: IdempotencyKeyFactory;
    },
  ) {}

  async execute(input: { childId: string; rewardId: string }) {
    const reward = await this.deps.rewards.get(input.rewardId);
    if (!reward || reward.archived)
      return fail(appError('REWARD_ARCHIVED', 'This experience is no longer available'));
    const missing = pointsMissingFor(reward, await this.deps.balances.balance(input.childId));
    if (missing > 0) {
      return fail(
        appError('INSUFFICIENT_BALANCE', 'Balance is not enough for this redemption', { missing }),
      );
    }
    return this.deps.redemptions.request(input.rewardId, this.deps.keys.create());
  }
}

export class DeliverRedemption implements UseCase<{ redemptionId: string }, RedemptionResult> {
  constructor(
    private readonly deps: { redemptions: RedemptionGateway; keys: IdempotencyKeyFactory },
  ) {}

  execute(input: { redemptionId: string }) {
    return this.deps.redemptions.deliver(input.redemptionId, this.deps.keys.create());
  }
}

export class CancelRedemption implements UseCase<{ redemptionId: string }, RedemptionResult> {
  constructor(
    private readonly deps: { redemptions: RedemptionGateway; keys: IdempotencyKeyFactory },
  ) {}

  execute(input: { redemptionId: string }) {
    return this.deps.redemptions.cancel(input.redemptionId, this.deps.keys.create());
  }
}

export class ListPendingRedemptions implements UseCase<void, RedemptionSummary[]> {
  constructor(private readonly redemptions: RedemptionGateway) {}

  async execute() {
    return ok(await this.redemptions.list({ status: 'REQUESTED' }));
  }
}
