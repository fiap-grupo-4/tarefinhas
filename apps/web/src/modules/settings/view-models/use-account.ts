'use client';

import { appError, type AppResult, type CurrentSession } from '@app/application';
import { fail, ok } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  queryKeys,
  SIGN_OUT_KEY,
  useRefreshSession,
  useSecretMutation,
  useUseCases,
} from '@/shared';

type UseCases = ReturnType<typeof useUseCases>;

/** Answers that may hide a deletion that already went through: the family may be gone. */
const LOST_ANSWERS = new Set(['NETWORK_ERROR', 'REMOTE_ERROR', 'INTERNAL_ERROR', 'FORBIDDEN']);
/** The server may still be deleting when the answer does not come back. */
const MAYBE_STILL_RUNNING = new Set(['NETWORK_ERROR', 'REMOTE_ERROR']);

/**
 * Deleting signs the device out, so it runs under the sign-out key: the gate sends no return path.
 * The PIN goes through the secret mutation, so it is not kept in the mutation after the attempt.
 */
export function useDeleteFamily() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const router = useRouter();
  const refreshSession = useRefreshSession();
  return useSecretMutation(
    async ({ pin }: { pin: string }): Promise<AppResult<void>> => {
      const asker = userIdOf(queryClient.getQueryData<CurrentSession>(queryKeys.session));
      const deleted = await useCases.account.deleteFamily.execute({ pin, confirmation: true });
      if (deleted.success || !LOST_ANSWERS.has(deleted.error.code)) return deleted;
      return outcomeAfterLostAnswer(useCases, deleted.error.code, asker);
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

/**
 * A lost answer is decided by asking again. Gone for the same account: leave this device. Still there:
 * keep the error, unless the server may still be deleting. Another account, or no answer: unknown.
 */
async function outcomeAfterLostAnswer(
  useCases: UseCases,
  code: string,
  asker: string | undefined,
): Promise<AppResult<void>> {
  const session = await useCases.account.getCurrentSession.execute();
  if (!session.success || userIdOf(session.data) !== asker || asker === undefined) {
    return unknownResult();
  }
  if (session.data.status === 'NO_FAMILY') {
    const left = await useCases.account.signOutOnThisDevice.execute();
    return left.success ? ok(undefined) : unknownResult();
  }
  if (session.data.status === 'GUARDIAN' || session.data.status === 'CHILD_MODE') {
    return MAYBE_STILL_RUNNING.has(code)
      ? unknownResult()
      : fail(appError(code, 'The family was not deleted'));
  }
  return unknownResult();
}

function userIdOf(session: CurrentSession | undefined) {
  return session && 'user' in session ? session.user.id : undefined;
}

function unknownResult() {
  return fail(appError('DELETE_RESULT_UNKNOWN', 'The result of the deletion is unknown'));
}
