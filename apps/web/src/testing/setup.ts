// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { useMemo, useSyncExternalStore } from 'react';
import { afterEach, vi } from 'vitest';
import { router } from './router';

vi.mock('next/navigation', () => {
  const useHref = () => useSyncExternalStore(router.subscribe, () => router.url.href);
  return {
    useRouter: () => router,
    usePathname: () => new URL(useHref()).pathname,
    useSearchParams: () => {
      const href = useHref();
      return useMemo(() => new URL(href).searchParams, [href]);
    },
  };
});

afterEach(() => {
  if (typeof document !== 'undefined') cleanup();
});
