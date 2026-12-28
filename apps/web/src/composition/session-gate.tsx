'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { ChildDeviceScreen, ChildModeScreen } from '@/modules/account';
import {
  Failure,
  KeepOnFailure,
  Loading,
  sessionIdentity,
  sharedStyles,
  useSession,
  useSignedOutByChoice,
} from '@/shared';
import { familyAccess } from './session-routing';

/** Renders the guardian screens only after the session says so: nothing private before that. */
export function SessionGate({ children }: { children: ReactNode }) {
  const session = useSession();
  const path = usePathname();
  const router = useRouter();
  const redirected = useRef(false);
  const signedOutByChoice = useSignedOutByChoice();
  // The query is read from the address: `useSearchParams` would ask for a Suspense boundary at
  // build time, and there is a session only in the browser.
  const access = session.data
    ? familyAccess(session.data, path + window.location.search)
    : undefined;
  // A failed check decides nothing: what it last answered may no longer hold.
  const answer = session.isError ? undefined : access;
  const leaving = signedOutByChoice && !session.isError && session.data?.status === 'SIGNED_OUT';
  const refused = answer?.kind === 'redirect' ? answer.to : undefined;
  const destination = leaving ? '/entrar' : refused;

  useEffect(() => {
    if (!destination) {
      redirected.current = false;
    } else if (!redirected.current) {
      redirected.current = true;
      router.replace(destination);
    }
  }, [destination, router]);

  if (access?.kind === 'allow') {
    // The key starts the screens over for another account or family.
    return (
      <KeepOnFailure
        key={sessionIdentity(session.data)}
        failure={session.error}
        onRetry={session.refetch}
      >
        {children}
      </KeepOnFailure>
    );
  }
  if (session.isError) {
    return (
      <div className={sharedStyles.notice}>
        <Failure cause={session.error} onRetry={session.refetch} />
      </div>
    );
  }
  if (access?.kind === 'child-mode') return <ChildModeScreen />;
  if (access?.kind === 'child-device') return <ChildDeviceScreen />;
  return <Loading />;
}
