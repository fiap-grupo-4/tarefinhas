import type { Redemption, RedemptionStatus, Reward } from '@app/domain';
import type { DbExecutor } from '../../../shared/db';

export interface StoreRepository {
  findReward(id: string): Promise<Reward | undefined>;
  insertRedemption(redemption: Redemption): Promise<void>;
  findRedemption(id: string, options?: { forUpdate?: boolean }): Promise<Redemption | undefined>;
  resolveRedemption(input: {
    id: string;
    status: RedemptionStatus;
    resolvedBy: string;
    resolvedAt: Date;
  }): Promise<void>;
}

export function createStoreRepository(db: DbExecutor): StoreRepository {
  return {
    async findReward(id) {
      return db
        .selectFrom('reward')
        .select(['id', 'familyId', 'title', 'icon', 'cost', 'archived'])
        .where('id', '=', id)
        .executeTakeFirst();
    },

    async insertRedemption(redemption) {
      await db.insertInto('redemption').values(redemption).execute();
    },

    async findRedemption(id, options) {
      let query = db
        .selectFrom('redemption')
        .select([
          'id',
          'rewardId',
          'childId',
          'familyId',
          'status',
          'costSnapshot',
          'titleSnapshot',
        ])
        .where('id', '=', id);
      if (options?.forUpdate) query = query.forUpdate();
      const row = await query.executeTakeFirst();
      return row ? { ...row, status: row.status as RedemptionStatus } : undefined;
    },

    async resolveRedemption(input) {
      await db
        .updateTable('redemption')
        .set({ status: input.status, resolvedBy: input.resolvedBy, resolvedAt: input.resolvedAt })
        .where('id', '=', input.id)
        .execute();
    },
  };
}

export class InMemoryStoreRepository implements StoreRepository {
  readonly rewards = new Map<string, Reward>();
  readonly redemptions = new Map<string, Redemption>();

  async findReward(id: string) {
    return this.rewards.get(id);
  }

  async insertRedemption(redemption: Redemption) {
    this.redemptions.set(redemption.id, redemption);
  }

  async findRedemption(id: string) {
    const redemption = this.redemptions.get(id);
    return redemption ? { ...redemption } : undefined;
  }

  async resolveRedemption(input: { id: string; status: RedemptionStatus }) {
    const redemption = this.redemptions.get(input.id);
    if (redemption) this.redemptions.set(input.id, { ...redemption, status: input.status });
  }
}
