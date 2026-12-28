import type { QueryClient } from '@tanstack/react-query';
import { createUseCases } from '@app/application/testing';
import { createSampleFamily, InMemoryBackend } from '@app/application/testing';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { expect, vi } from 'vitest';
import { ThemeProvider } from '@/composition/theme-provider';
import { AppProviders, createQueryClient, type AppServices } from '@/shared';
import { router } from './router';

export function servicesFor(backend: InMemoryBackend): AppServices {
  return {
    useCases: createUseCases(backend),
    createFamily: (input) => backend.families.createFamily(input),
    registerAccount: (credentials) => backend.auth.signUp(credentials),
  };
}

/** Signed in as Ana, the guardian of the sample family (PIN 1234). */
export function guardianBackend() {
  return createSampleFamily();
}

export function signedOutBackend() {
  const family = createSampleFamily();
  family.backend.currentUserId = undefined;
  return family;
}

export function emptyBackend() {
  return new InMemoryBackend();
}

export function renderApp(
  ui: ReactNode,
  {
    backend = guardianBackend().backend,
    path = '/',
    complexity,
    retries,
    queryClient: cache,
  }: {
    backend?: InMemoryBackend;
    path?: string;
    complexity?: 'simple';
    /** Queries retry as they do in the application. */
    retries?: true;
    /** A visit that starts from the cache an earlier visit left behind. */
    queryClient?: QueryClient;
  } = {},
) {
  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
  router.reset(path);
  const user = userEvent.setup();
  const queryClient = cache ?? createQueryClient(retries ? {} : { retry: false });
  const view = render(
    <ThemeProvider initialPreferences={complexity ? { complexity } : {}}>
      <AppProviders services={servicesFor(backend)} queryClient={queryClient}>
        {ui}
      </AppProviders>
    </ThemeProvider>,
  );
  return { ...view, backend, router, user, queryClient };
}

export async function expectNoAxeViolations(container: Element) {
  const { violations } = await axe.run(container, {
    // jsdom computes no colours; contrast is verified on the tokens and in the browser.
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  expectNamesToContainTheirText(container);
}

/** WCAG 2.5.3: voice users say the text they see. The axe rule for it finds nothing in jsdom. */
function expectNamesToContainTheirText(container: Element) {
  for (const control of container.querySelectorAll('button[aria-label], a[aria-label]')) {
    const text = control.textContent?.trim().toLowerCase();
    if (text) expect(control.getAttribute('aria-label')?.toLowerCase()).toContain(text);
  }
}

export { vi };

/** Everything the commands of this tab were given: passwords and PINs must not be in it. */
export function cached(queryClient: QueryClient) {
  return JSON.stringify(
    queryClient
      .getMutationCache()
      .getAll()
      .map((mutation) => mutation.state.variables ?? null),
  );
}
