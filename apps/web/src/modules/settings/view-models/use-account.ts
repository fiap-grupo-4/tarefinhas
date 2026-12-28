'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { SIGN_OUT_KEY, sendNow, useRefreshSession, useUseCases } from '@/shared';

/** Deleting signs the device out, so it runs under the sign-out key: the gate sends no return path. */
export function useDeleteFamily() {
  const useCases = useUseCases();
  const router = useRouter();
  const refreshSession = useRefreshSession();
  return useMutation({
    mutationKey: SIGN_OUT_KEY,
    // The PIN is a secret: it must not outlive the attempt in the cache.
    gcTime: 0,
    mutationFn: ({ pin }: { pin: string }) =>
      sendNow(() => useCases.account.deleteFamily.execute({ pin, confirmation: true })),
    onSuccess: async () => {
      // Leave the family screen before the session is asked again, or the gate sends it back here.
      router.replace('/entrar');
      await refreshSession();
    },
  });
}
