'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { ChildDeviceScreen, ChildModeScreen } from '@/modules/account';
import { Failure, Loading, useSession, useSignedOutByChoice } from '@/shared';
import { familyAccess } from './session-routing';

/** Renders the guardian screens only after the session says so: nothing private before that. */
export function SessionGate({ children }: { children: ReactNode }) {
  const session = useSession();
  const path = usePathname();
  const router = useRouter();
  const redirected = useRef(false);
  const signedOutByChoice = useSignedOutByChoice();
  // A failed check is neither signed out nor a guardian, whatever an earlier answer said.
  const access = session.isError || !session.data ? undefined : familyAccess(session.data, path);
  const leaving = signedOutByChoice && session.data?.status === 'SIGNED_OUT';
  const refused = access?.kind === 'redirect' ? access.to : undefined;
  const destination = leaving ? '/entrar' : refused;

  useEffect(() => {
    if (!destination) {
      redirected.current = false;
    } else if (!redirected.current) {
      redirected.current = true;
      router.replace(destination);
    }
  }, [destination, router]);

  if (session.isError) return <Failure cause={session.error} onRetry={session.refetch} />;
  if (access?.kind === 'child-mode') return <ChildModeScreen />;
  if (access?.kind === 'child-device') return <ChildDeviceScreen />;
  return access?.kind === 'allow' ? children : <Loading />;
}
