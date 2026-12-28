'use client';

import type { CurrentSession } from '@app/application';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { queryKeys, useAppQuery, useSession, useUseCases } from '@/shared';

export type SignUpStep = 'account' | 'family' | 'pin' | 'child' | 'done' | 'recovery';

export const stepPaths: Record<SignUpStep, string> = {
  account: '/cadastro',
  family: '/cadastro',
  pin: '/cadastro/pin',
  child: '/cadastro/crianca',
  done: '/painel',
  recovery: '/nova-senha',
};

function stepOf(session: CurrentSession, childCount: number | undefined): SignUpStep | undefined {
  switch (session.status) {
    case 'SIGNED_OUT':
      return 'account';
    case 'NO_FAMILY':
      // An anonymous account is a child device: it never creates a family.
      return session.user.isAnonymous ? 'done' : 'family';
    case 'PASSWORD_RECOVERY':
      return 'recovery';
    case 'GUARDIAN':
      if (!session.hasPin) return 'pin';
      if (childCount === undefined) return undefined;
      return childCount === 0 ? 'child' : 'done';
    case 'CHILD_MODE':
    case 'CHILD_DEVICE':
      return 'done';
  }
}

/** Where the sign up stands, read from what already exists, so a reload resumes it. */
export function useSignUpStep() {
  const useCases = useUseCases();
  const session = useSession();
  const needsChildren = session.data?.status === 'GUARDIAN' && session.data.hasPin;
  const children = useAppQuery(
    queryKeys.children,
    () => useCases.children.listChildren.execute({}),
    { enabled: needsChildren },
  );
  const failed = session.isError ? session : children.isError ? children : undefined;
  const lastStep = session.data ? stepOf(session.data, children.data?.length) : undefined;
  return {
    session: session.data,
    step: failed ? undefined : lastStep,
    /** What the last answer said, for the screen kept under a failure. */
    lastStep,
    failure: failed?.error,
    retry: () => failed?.refetch(),
  };
}

export function useRedirect(path: string | undefined) {
  const router = useRouter();
  useEffect(() => {
    if (path) router.replace(path);
  }, [path, router]);
}
