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
        // Leave the family screen before the session is asked again, or the gate sends it back here.
        router.replace('/entrar');
        await refreshSession();
      },
    },
  );
}
