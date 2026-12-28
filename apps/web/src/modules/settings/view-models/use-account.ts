'use client';

import { appError, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';
import { useRouter } from 'next/navigation';
import { SIGN_OUT_KEY, useRefreshSession, useSecretMutation, useUseCases } from '@/shared';

type UseCases = ReturnType<typeof useUseCases>;

/** Answers that may hide a deletion that already went through: the family may be gone. */
const LOST_ANSWERS = new Set(['NETWORK_ERROR', 'REMOTE_ERROR', 'INTERNAL_ERROR', 'FORBIDDEN']);

/**
 * Deleting signs the device out, so it runs under the sign-out key: the gate sends no return path.
 * The PIN goes through the secret mutation, so it is not kept in the mutation after the attempt.
 */
export function useDeleteFamily() {
  const useCases = useUseCases();
  const router = useRouter();
  const refreshSession = useRefreshSession();
  return useSecretMutation(
    async ({ pin }: { pin: string }): Promise<AppResult<void>> => {
      const deleted = await useCases.account.deleteFamily.execute({ pin, confirmation: true });
      if (deleted.success || !LOST_ANSWERS.has(deleted.error.code)) return deleted;
      return outcomeAfterLostAnswer(useCases, deleted);
    },
    {
      mutationKey: SIGN_OUT_KEY,
      // The attempt leaves the cache with its answer: nothing of it lingers after the dialog.
      gcTime: 0,
      onSuccess: async () => {
        // Leave the family screen before the session is asked again, or the gate sends it back here.
        router.replace('/entrar');
        await refreshSession();
      },
    },
  );
}

/** A lost answer is decided by asking again: gone is a success, still there keeps the error, no answer is unknown. */
async function outcomeAfterLostAnswer(
  useCases: UseCases,
  lost: Extract<AppResult<void>, { success: false }>,
): Promise<AppResult<void>> {
  const session = await useCases.account.getCurrentSession.execute();
  if (!session.success) return unknownResult();
  if (session.data.status === 'NO_FAMILY') {
    await useCases.account.signOut.execute();
    return ok(undefined);
  }
  if (session.data.status === 'GUARDIAN' || session.data.status === 'CHILD_MODE') return lost;
  return unknownResult();
}

function unknownResult() {
  return fail(appError('DELETE_RESULT_UNKNOWN', 'The result of the deletion is unknown'));
}
