'use client';

import { t } from '@app/i18n';
import { ErrorState } from '@app/ui-web';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { AppProviders, createQueryClient, Loading, queryKeys, type AppServices } from '@/shared';
import { createAppServices } from './container';
import { LookFollowsSession } from './look-follows-session';

interface App {
  services: AppServices;
  queryClient: ReturnType<typeof createQueryClient>;
}

let app: App | Error | undefined;

function startApp(): App | Error {
  try {
    app ??= { services: createAppServices(), queryClient: createQueryClient() };
  } catch (cause) {
    app = cause as Error;
  }
  return app;
}

const neverChanges = () => () => {};

function Services({ app: { services, queryClient }, children }: { app: App; children: ReactNode }) {
  useEffect(() => {
    // Another tab signed in, out or into child mode.
    const askAgain = () => void queryClient.invalidateQueries({ queryKey: queryKeys.session });
    window.addEventListener('storage', askAgain);
    return () => window.removeEventListener('storage', askAgain);
  }, [queryClient]);

  return (
    <AppProviders services={services} queryClient={queryClient}>
      <LookFollowsSession />
      {children}
    </AppProviders>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const inBrowser = useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
  if (!inBrowser) return <Loading />;
  const started = startApp();
  if (started instanceof Error) {
    return <ErrorState message={`${t('common.states.loadError')} ${started.message}`} />;
  }
  return <Services app={started}>{children}</Services>;
}
