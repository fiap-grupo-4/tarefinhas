'use client';

import type { Child } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, useAppMutation, useAppQuery, useSession, useUseCases } from '@/shared';

export interface ChildProfileInput {
  nickname: string;
  avatar: string;
  schoolStage: string;
}

export function useChildren() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.children, () => useCases.children.listChildren.execute({}));
}

/** Registers a child, or changes the one with `childId`. */
export function useSaveChild(onSaved: (child: Child) => void) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const session = useSession().data;
  const familyId = session?.status === 'GUARDIAN' ? session.familyId : '';
  return useAppMutation(
    ({ childId, ...profile }: ChildProfileInput & { childId?: string | undefined }) =>
      childId
        ? useCases.children.updateChild.execute({ childId, changes: profile })
        : useCases.children.registerChild.execute({ familyId, ...profile }),
    {
      onSuccess: async (child) => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.children });
        onSaved(child);
      },
    },
  );
}

export function useArchiveChild(onArchived: (child: Child) => void) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  return useAppMutation((childId: string) => useCases.children.archiveChild.execute({ childId }), {
    onSuccess: async (child) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.children });
      onArchived(child);
    },
  });
}
