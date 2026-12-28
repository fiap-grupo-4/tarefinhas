'use client';

import type { CurrentSession } from '@app/application';
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { errorMessage } from './errors';
import { queryKeys } from './query-keys';
import { AppFailure, sendNow, unwrap } from './result';
import { useUseCases } from './services';
import { useToast } from './toast';

/** Marks a sign out by choice, deletion included, while it runs: the gate then sends no return path. */
export const SIGN_OUT_KEY = ['sign-out'];
const SIGN_OUT = SIGN_OUT_KEY;
/**
 * How long one try of the check may take. A screen already shown gets no second try, so this is also
 * how long it stays in reach; the first load tries twice.
 */
const CHECK_LIMIT_MS = 10_000;

function withinLimit<T>(check: Promise<T>) {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    const tooLong = { code: 'NETWORK_ERROR', message: 'The session check took too long' } as const;
    timer = setTimeout(() => reject(new AppFailure(tooLong)), CHECK_LIMIT_MS);
  });
  return Promise.race([check, limit]).finally(() => clearTimeout(timer));
}

/** Who is signed in, and to which family: what screens and caches belong to. */
export function sessionIdentity(session: CurrentSession | undefined) {
  if (!session || !('user' in session)) return undefined;
  return `${session.user.id}:${'familyId' in session ? session.familyId : ''}`;
}

function forgetFamilyData(queryClient: QueryClient) {
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== queryKeys.session[0],
  });
}

/** Command answers count too: an invite link stays in them. */
function forgetPreviousAccount(queryClient: QueryClient) {
  forgetFamilyData(queryClient);
  const commands = queryClient.getMutationCache();
  for (const command of commands.getAll()) {
    // The guard reads this one to tell a sign out from a session that ended.
    if (command.options.mutationKey !== SIGN_OUT) commands.remove(command);
  }
}

export function useSession() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.session,
    // Every focus of the window asks again: child mode or sign out may happen in another tab.
    staleTime: 0,
    // Paused while offline, the last answer would stay on screen without limit.
    networkMode: 'always',
    ...(queryClient.getQueryData(queryKeys.session) ? { retry: false } : {}),
    queryFn: async ({ signal }) => {
      const session = await withinLimit(unwrap(useCases.account.getCurrentSession.execute()));
      // A cancelled check still arrives: it is old news and must not empty what came after.
      if (signal.aborted) return session;
      const previous = queryClient.getQueryData<CurrentSession>(queryKeys.session);
      // Another account or family in this tab must not see what the last one loaded.
      const owner = sessionIdentity(previous);
      if (owner && owner !== sessionIdentity(session)) forgetPreviousAccount(queryClient);
      return session;
    },
  });
}

/** After signing in, joining a family or changing the PIN: keeps the screen while it asks again. */
export function useRefreshSession() {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    // A check already on its way would answer with the session from before.
    await queryClient.cancelQueries({ queryKey: queryKeys.session });
    forgetFamilyData(queryClient);
    await queryClient.invalidateQueries({ queryKey: queryKeys.session });
  }, [queryClient]);
}

/** Only a sign out on its way or done counts: a refused one (a wrong PIN) must not send anyone to the sign in page. */
export function useSignedOutByChoice() {
  const running = useMutationState({ filters: { mutationKey: SIGN_OUT, status: 'pending' } });
  const done = useMutationState({ filters: { mutationKey: SIGN_OUT, status: 'success' } });
  return running.length > 0 || done.length > 0;
}

export function useSignOut(destination = '/entrar') {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { show } = useToast();
  const signOut = useMutation({
    mutationKey: SIGN_OUT,
    mutationFn: () => sendNow(() => useCases.account.signOut.execute()),
    onError: (cause) => show(errorMessage(cause), 'danger'),
    onSuccess: async () => {
      router.replace(destination);
      forgetPreviousAccount(queryClient);
      // Reset, not invalidate: nothing private stays on screen while the session is asked again.
      await queryClient.resetQueries({ queryKey: queryKeys.session });
    },
  });
  return () => {
    if (signOut.isPending) return;
    signOut.mutate();
  };
}
