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
import { unwrap } from './result';
import { useUseCases } from './services';
import { useToast } from './toast';

const SIGN_OUT = ['sign-out'];

const userOf = (session: CurrentSession | undefined) =>
  session && 'user' in session ? session.user.id : undefined;

function forgetFamilyData(queryClient: QueryClient) {
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== queryKeys.session[0],
  });
}

export function useSession() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.session,
    // Every focus of the window asks again: child mode or sign out may happen in another tab.
    staleTime: 0,
    queryFn: async () => {
      const session = await unwrap(useCases.account.getCurrentSession.execute());
      const previous = queryClient.getQueryData<CurrentSession>(queryKeys.session);
      // Another account in this tab must not see what the last one loaded.
      if (previous && userOf(previous) !== userOf(session)) forgetFamilyData(queryClient);
      return session;
    },
  });
}

/** After signing in, joining a family or changing the PIN: keeps the screen while it asks again. */
export function useRefreshSession() {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    forgetFamilyData(queryClient);
    await queryClient.invalidateQueries({ queryKey: queryKeys.session });
  }, [queryClient]);
}

/** The guard keeps no return path for who left on purpose: the next person is somebody else. */
export const useSignedOutByChoice = () =>
  useMutationState({ filters: { mutationKey: SIGN_OUT } }).length > 0;

export function useSignOut() {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { show } = useToast();
  const signOut = useMutation({
    mutationKey: SIGN_OUT,
    mutationFn: () => unwrap(useCases.account.signOut.execute()),
    onSuccess: async () => {
      router.replace('/entrar');
      forgetFamilyData(queryClient);
      // Reset, not invalidate: nothing private stays on screen while the session is asked again.
      await queryClient.resetQueries({ queryKey: queryKeys.session });
    },
  });
  return () => {
    if (signOut.isPending) return;
    signOut.mutate(undefined, { onError: (cause) => show(errorMessage(cause), 'danger') });
  };
}
