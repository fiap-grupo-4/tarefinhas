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
import { useTheme } from '@/composition/theme-provider';
import { useCallback } from 'react';
import { errorMessage } from './errors';
import { queryKeys } from './query-keys';
import { unwrap } from './result';
import { useUseCases } from './services';
import { useToast } from './toast';

/** Marks a sign out by choice, deletion included, while it runs: the gate then sends no return path. */
export const SIGN_OUT_KEY = ['sign-out'];
const SIGN_OUT = SIGN_OUT_KEY;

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
    queryFn: async () => {
      const session = await unwrap(useCases.account.getCurrentSession.execute());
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

/** The guard keeps no return path for who left on purpose: the next person is somebody else. */
export const useSignedOutByChoice = () =>
  useMutationState({ filters: { mutationKey: SIGN_OUT } }).length > 0;

export function useSignOut(destination = '/entrar') {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { show } = useToast();
  const { replacePreferences } = useTheme();
  const signOut = useMutation({
    mutationKey: SIGN_OUT,
    mutationFn: () => unwrap(useCases.account.signOut.execute()),
    onSuccess: async () => {
      router.replace(destination);
      // The look of the account that left must not stay on the device for the next person.
      replacePreferences({});
      forgetPreviousAccount(queryClient);
      // Reset, not invalidate: nothing private stays on screen while the session is asked again.
      await queryClient.resetQueries({ queryKey: queryKeys.session });
    },
  });
  return () => {
    if (signOut.isPending) return;
    signOut.mutate(undefined, { onError: (cause) => show(errorMessage(cause), 'danger') });
  };
}
