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

// jsdom has no layout: scrolling into view is a no-op here, and a test that cares spies on it.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

afterEach(() => {
  if (typeof document !== 'undefined') cleanup();
});
