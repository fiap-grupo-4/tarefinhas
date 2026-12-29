'use client';

import type { AppResult, AuthUser } from '@app/application';
import type { UseCases } from '@app/application/testing';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { createContext, useContext, type ReactNode } from 'react';
import { LeaveGuardProvider } from './unsaved-changes';
import { RouteFocus } from './route-focus';
import { ToastProvider } from './toast';

/** What the screens may reach. Only `composition/` knows what is behind it. */
export interface AppServices {
  useCases: UseCases;
  /** Finishes a sign up that stopped between the account and the family. */
  createFamily(input: {
    familyName: string;
    displayName: string;
  }): Promise<AppResult<{ familyId: string }>>;
  /** An account without a family, for who is joining one by invite. */
  registerAccount(credentials: { email: string; password: string }): Promise<AppResult<AuthUser>>;
}

const ServicesContext = createContext<AppServices | null>(null);

export function AppProviders({
  services,
  queryClient,
  children,
}: {
  services: AppServices;
  queryClient: QueryClient;
  children: ReactNode;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <ServicesContext.Provider value={services}>
        <LeaveGuardProvider>
          <ToastProvider>
            <RouteFocus />
            {children}
          </ToastProvider>
        </LeaveGuardProvider>
      </ServicesContext.Provider>
    </QueryClientProvider>
  );
}

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside AppProviders');
  return services;
}

export const useUseCases = () => useServices().useCases;
