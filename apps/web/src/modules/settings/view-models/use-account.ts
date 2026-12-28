'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { SIGN_OUT_KEY, unwrap, useRefreshSession, useUseCases } from '@/shared';
import { useTheme } from '@/composition/theme-provider';

/** Deleting signs the device out, so it runs under the sign-out key: the gate sends no return path. */
export function useDeleteFamily() {
  const useCases = useUseCases();
  const router = useRouter();
  const refreshSession = useRefreshSession();
  const { replacePreferences } = useTheme();
  return useMutation({
    mutationKey: SIGN_OUT_KEY,
    mutationFn: ({ pin }: { pin: string }) =>
      unwrap(useCases.account.deleteFamily.execute({ pin, confirmation: true })),
    onSuccess: async () => {
      // Leave the family screen before the session is asked again, or the gate sends it back here.
      router.replace('/entrar');
      replacePreferences({});
      await refreshSession();
    },
  });
}
