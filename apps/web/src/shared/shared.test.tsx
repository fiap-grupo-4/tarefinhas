// @vitest-environment jsdom
import { t } from '@app/i18n';
import { ok } from '@app/domain';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { cached, guardianBackend, renderApp } from '@/testing/render';
import {
  AppFailure,
  errorMessage,
  queryKeys,
  useFamilyRealtime,
  useRefreshSession,
  useSecretMutation,
  useSession,
} from '.';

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

describe('useSession', () => {
  it('lets a cancelled check arrive late without emptying what the newer one filled', async () => {
    const { backend } = guardianBackend();
    let refresh = async () => {};
    function Probe() {
      useSession();
      refresh = useRefreshSession();
      return null;
    }
    const view = renderApp(<Probe />, { backend });
    const user = () => view.queryClient.getQueryData<{ user?: { id: string } }>(queryKeys.session);
    await waitFor(() => expect(user()).toBeDefined());

    const { currentUser } = backend.auth;
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    backend.auth.currentUser = async () => {
      const answer = await currentUser();
      await held;
      return answer;
    };
    void view.queryClient.refetchQueries({ queryKey: queryKeys.session });

    backend.users.set('bia-user', { id: 'bia-user', isAnonymous: false });
    backend.currentUserId = 'bia-user';
    backend.auth.currentUser = currentUser;
    await act(() => refresh());
    view.queryClient.setQueryData(queryKeys.tasks, ['task of the newer account']);

    await act(async () => {
      release();
      await held;
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(view.queryClient.getQueryData(queryKeys.tasks)).toEqual(['task of the newer account']);
    expect(user()?.user?.id).toBe('bia-user');
  });
});

describe('useSecretMutation', () => {
  it('runs with the secret and leaves none of it in the cache', async () => {
    const run = vi.fn(async (secret: { password: string }) => ok(secret.password.length));
    let send = async (_: { password: string }) => 0;
    function Probe() {
      send = useSecretMutation(run).mutateAsync;
      return null;
    }
    const view = renderApp(<Probe />);
    let length = 0;
    await act(async () => void (length = await send({ password: 'senha-muito-boa' })));
    expect(length).toBe(15);
    expect(run).toHaveBeenCalledWith({ password: 'senha-muito-boa' });
    expect(cached(view.queryClient)).not.toContain('senha-muito-boa');
  });
});
