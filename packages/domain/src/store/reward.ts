import { z } from 'zod';
import { DomainError, fail, ok, type Result } from '../shared';

export const rewardSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  title: z.string().trim().min(1).max(80),
  icon: z.string().min(1),
  cost: z.number().int().positive().max(100_000),
  archived: z.boolean(),
});

export type Reward = z.infer<typeof rewardSchema>;

export const rewardChangesSchema = rewardSchema
  .pick({ title: true, icon: true, cost: true })
  .partial();

export function createReward(input: unknown): Result<Reward, DomainError> {
  const parsed = rewardSchema.safeParse(input);
  return parsed.success
    ? ok(parsed.data)
    : fail(new DomainError('INVALID_REWARD', 'Reward data is invalid', parsed.error.issues));
}

export function updateReward(reward: Reward, changes: unknown): Result<Reward, DomainError> {
  const parsed = rewardChangesSchema.safeParse(changes);
  if (!parsed.success) {
    return fail(new DomainError('INVALID_REWARD', 'Reward data is invalid', parsed.error.issues));
  }
  return createReward({ ...reward, ...parsed.data });
}

export function archiveReward(reward: Reward): Reward {
  return { ...reward, archived: true };
}
