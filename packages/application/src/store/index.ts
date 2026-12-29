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
  list(options?: { includeArchived?: boolean }): Promise<AppResult<Reward[]>>;
  get(id: string): Promise<AppResult<Reward | undefined>>;
  save(reward: Reward): Promise<AppResult<void>>;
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
  list(options: { status?: RedemptionStatus | undefined }): Promise<AppResult<RedemptionSummary[]>>;
}

export interface BalanceQuery {
  balance(childId: string): Promise<AppResult<number>>;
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
    if (!reward.success) return reward;
    const saved = await this.deps.rewards.save(reward.data);
    return saved.success ? reward : saved;
  }
}

export class UpdateReward implements UseCase<
  { rewardId: string; changes: Partial<RewardInput> },
  Reward
> {
  constructor(private readonly rewards: RewardRepository) {}

  async execute(input: { rewardId: string; changes: Partial<RewardInput> }) {
    const found = await this.rewards.get(input.rewardId);
    if (!found.success) return found;
    if (!found.data) return fail(appError('NOT_FOUND', 'Experience not found'));
    const reward = fromDomain(updateReward(found.data, input.changes));
    if (!reward.success) return reward;
    const saved = await this.rewards.save(reward.data);
    return saved.success ? reward : saved;
  }
}

export class ArchiveReward implements UseCase<{ rewardId: string }, Reward> {
  constructor(private readonly rewards: RewardRepository) {}

  async execute(input: { rewardId: string }) {
    const found = await this.rewards.get(input.rewardId);
    if (!found.success) return found;
    if (!found.data) return fail(appError('NOT_FOUND', 'Experience not found'));
    const archived = archiveReward(found.data);
    const saved = await this.rewards.save(archived);
    return saved.success ? ok(archived) : saved;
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
    if (!rewards.success) return rewards;
    const read = input.childId ? await this.deps.balances.balance(input.childId) : undefined;
    if (read && !read.success) return read;
    const balance = read?.data;
    return ok({
      ...(balance === undefined ? {} : { balance }),
      items: rewards.data.map((reward) => {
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
    const found = await this.deps.rewards.get(input.rewardId);
    if (!found.success) return found;
    const reward = found.data;
    if (!reward || reward.archived)
      return fail(appError('REWARD_ARCHIVED', 'This experience is no longer available'));
    const balance = await this.deps.balances.balance(input.childId);
    if (!balance.success) return balance;
    const missing = pointsMissingFor(reward, balance.data);
    if (missing > 0) {
      return fail(
        appError('INSUFFICIENT_BALANCE', 'Balance is not enough for this redemption', { missing }),
      );
    }
    return this.deps.redemptions.request(input.rewardId, this.deps.keys.create());
  }
}

/** Failures that do not tell whether the server ran the command. */
const UNKNOWN_OUTCOMES = new Set([
  'NETWORK_ERROR',
  'REMOTE_ERROR',
  'INTERNAL_ERROR',
  'IDEMPOTENCY_CONFLICT',
]);

/**
 * Keeps the idempotency key of a command until its outcome is known, so that trying the same
 * action again cannot run it twice.
 */
class RetryableCommand {
  private readonly pendingKeys = new Map<string, string>();

  constructor(private readonly keys: IdempotencyKeyFactory) {}

  async run<T>(target: string, send: (key: string) => Promise<AppResult<T>>) {
    const key = this.pendingKeys.get(target) ?? this.keys.create();
    this.pendingKeys.set(target, key);
    const result = await send(key);
    if (result.success || !UNKNOWN_OUTCOMES.has(result.error.code)) this.pendingKeys.delete(target);
    return result;
  }
}

export class DeliverRedemption implements UseCase<{ redemptionId: string }, RedemptionResult> {
  private readonly command: RetryableCommand;

  constructor(
    private readonly deps: { redemptions: RedemptionGateway; keys: IdempotencyKeyFactory },
  ) {
    this.command = new RetryableCommand(deps.keys);
  }

  execute({ redemptionId }: { redemptionId: string }) {
    return this.command.run(redemptionId, (key) =>
      this.deps.redemptions.deliver(redemptionId, key),
    );
  }
}

export class CancelRedemption implements UseCase<{ redemptionId: string }, RedemptionResult> {
  private readonly command: RetryableCommand;

  constructor(
    private readonly deps: { redemptions: RedemptionGateway; keys: IdempotencyKeyFactory },
  ) {
    this.command = new RetryableCommand(deps.keys);
  }

  execute({ redemptionId }: { redemptionId: string }) {
    return this.command.run(redemptionId, (key) => this.deps.redemptions.cancel(redemptionId, key));
  }
}

export class ListPendingRedemptions implements UseCase<void, RedemptionSummary[]> {
  constructor(private readonly redemptions: RedemptionGateway) {}

  async execute() {
    return this.redemptions.list({ status: 'REQUESTED' });
  }
}
