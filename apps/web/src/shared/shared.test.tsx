// @vitest-environment jsdom
import { t } from '@app/i18n';
import { waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { guardianBackend, renderApp } from '@/testing/render';
import { AppFailure, errorMessage, queryKeys, useFamilyRealtime } from '.';

describe('errorMessage', () => {
  it('turns the code of a failure into its text', () => {
    expect(errorMessage(new AppFailure({ code: 'INVALID_PIN', message: 'x' }))).toBe(
      t('errors.INVALID_PIN'),
    );
  });

  it('never shows an unknown code or a technical message', () => {
    expect(errorMessage(new AppFailure({ code: 'WHATEVER', message: 'x' }))).toBe(
      t('errors.INTERNAL_ERROR'),
    );
    expect(errorMessage(new TypeError('boom'))).toBe(t('errors.INTERNAL_ERROR'));
  });
});

describe('useFamilyRealtime', () => {
  function Listener({ familyId }: { familyId: string }) {
    useFamilyRealtime(familyId);
    return null;
  }

  it('marks as stale what the event changes, and stops listening on unmount', async () => {
    const { backend, familyId } = guardianBackend();
    const view = renderApp(<Listener familyId={familyId} />, { backend });
    const invalidate = vi.spyOn(view.queryClient, 'invalidateQueries');
    await waitFor(() => expect(backend.listeners.size).toBe(1));

    backend.emit({ topic: 'occurrence', type: 'UPDATE' });
    const invalidated = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(invalidated).toEqual(
      expect.arrayContaining([queryKeys.queue, queryKeys.panel, queryKeys.day]),
    );
    expect(invalidated).not.toContainEqual(queryKeys.children);

    view.unmount();
    expect(backend.listeners.size).toBe(0);
  });

  it('refreshes the panel and the day when a help request arrives', async () => {
    const { backend, familyId } = guardianBackend();
    const view = renderApp(<Listener familyId={familyId} />, { backend });
    const invalidate = vi.spyOn(view.queryClient, 'invalidateQueries');
    await waitFor(() => expect(backend.listeners.size).toBe(1));

    backend.emit({ topic: 'help_request', type: 'INSERT' });
    const invalidated = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(invalidated).toEqual(
      expect.arrayContaining([queryKeys.alerts, queryKeys.panel, queryKeys.day]),
    );
  });
});
