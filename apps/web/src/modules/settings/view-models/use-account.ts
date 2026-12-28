'use client';

import { useRouter } from 'next/navigation';
import { useAppMutation, useRefreshSession, useUseCases } from '@/shared';

export function useDeleteFamily() {
  const useCases = useUseCases();
  const router = useRouter();
  const refreshSession = useRefreshSession();
  return useAppMutation(
    ({ pin }: { pin: string }) =>
      useCases.account.deleteFamily.execute({ pin, confirmation: true }),
    {
      onSuccess: async () => {
        await refreshSession();
        router.replace('/entrar');
      },
    },
  );
}
