'use client';

import { useEffect, useRef, useState } from 'react';
import { unwrap, useRefreshSession, useUseCases } from '@/shared';

// Tokens in the fragment are of no use here, and must not stay in the address either.
const carriesLink = /[?&#](code|error|error_code|access_token|refresh_token)=/;

/**
 * Hands the recovery link of the address over, once. The link works a single time, so it leaves the
 * address bar right away and a second run of the effect (strict mode) waits for the first.
 */
export function useRecoveryLink() {
  const useCases = useUseCases();
  const refreshSession = useRefreshSession();
  const [link] = useState(() =>
    carriesLink.test(window.location.href) ? window.location.href : undefined,
  );
  const opening = useRef<Promise<unknown>>(undefined);
  const [state, setState] = useState<{ pending: boolean; failure?: unknown }>({
    pending: link !== undefined,
  });

  useEffect(() => {
    if (!link) return;
    let listening = true;
    if (!opening.current) {
      opening.current = unwrap(useCases.account.openRecoverySession.execute({ url: link })).then(
        refreshSession,
      );
      // Not the current state: Next marks its own and then keeps its copy of the old address.
      window.history.replaceState(null, '', window.location.pathname);
    }
    opening.current.then(
      () => listening && setState({ pending: false }),
      (failure: unknown) => listening && setState({ pending: false, failure }),
    );
    return () => {
      listening = false;
    };
  }, [link, useCases, refreshSession]);

  return state;
}
