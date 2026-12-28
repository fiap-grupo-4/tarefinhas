'use client';

import type { Reward } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, useAppMutation, useAppQuery, useSession, useUseCases } from '@/shared';

export type RewardFields = Pick<Reward, 'title' | 'icon' | 'cost'>;

export function useRewards() {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.rewards, 'catalog'], () => useCases.store.listRewards.execute({}));
}

/** Registers an experience, or changes the one with `rewardId`. */
export function useSaveReward(onSaved: () => void) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const session = useSession().data;
  const familyId = session?.status === 'GUARDIAN' ? session.familyId : '';
  return useAppMutation(
    ({ rewardId, ...reward }: RewardFields & { rewardId?: string | undefined }) =>
      rewardId
        ? useCases.store.updateReward.execute({ rewardId, changes: reward })
        : useCases.store.createReward.execute({ familyId, reward }),
    {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.rewards });
        onSaved();
      },
    },
  );
}

export function useArchiveReward(onArchived: (reward: Reward) => void) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  return useAppMutation(
    (rewardId: string) => useCases.store.archiveReward.execute({ rewardId }),
    {
      onSuccess: async (reward) => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.rewards });
        onArchived(reward);
      },
    },
  );
}
