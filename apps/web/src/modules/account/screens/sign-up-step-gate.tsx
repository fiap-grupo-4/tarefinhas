'use client';

import type { ReactNode } from 'react';
import { Failure, KeepOnFailure, Loading, sessionIdentity } from '@/shared';
import { stepPaths, useRedirect, useSignUpStep } from '../view-models/use-sign-up-step';

/** The steps after the PIN, for a guardian who has one. Anyone else goes where they stopped. */
export function SignUpStepGate({ children }: { children: ReactNode }) {
  const { session, step, failure, retry } = useSignUpStep();
  const allowed = session?.status === 'GUARDIAN' && session.hasPin;
  useRedirect(!allowed && step ? stepPaths[step] : undefined);

  if (allowed) {
    return (
      // The key starts the screens over for another account.
      <KeepOnFailure key={sessionIdentity(session)} failure={failure} onRetry={retry}>
        {children}
      </KeepOnFailure>
    );
  }
  return failure ? <Failure cause={failure} onRetry={retry} /> : <Loading />;
}
