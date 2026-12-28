// @vitest-environment jsdom
import type { CurrentSession } from '@app/application';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { queryKeys } from './query-keys';
import { ToastProvider, useToast } from './toast';

let showFirstRender: ((message: string) => void) | undefined;

function Probe() {
  const toast = useToast();
  showFirstRender ??= toast.show;
  return (
    <button type="button" onClick={() => toast.show('Visível')}>
      Mostrar
    </button>
  );
}

function guardian(userId: string): CurrentSession {
  return {
    status: 'GUARDIAN',
    user: { id: userId, email: `${userId}@exemplo.test`, isAnonymous: false },
    guardianId: `guardian-${userId}`,
    displayName: 'Responsável',
    familyId: 'family-1',
    hasPin: false,
  };
}

function withoutFamily(userId: string): CurrentSession {
  return {
    status: 'NO_FAMILY',
    user: { id: userId, email: `${userId}@exemplo.test`, isAnonymous: false },
  };
}

function renderWith(session: CurrentSession) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.session, session);
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <Probe />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

describe('toasts across a change of person', () => {
  beforeEach(() => {
    showFirstRender = undefined;
  });

  it('drops the toasts on screen when another person signs in', async () => {
    const queryClient = renderWith(guardian('ana'));
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));
    expect(screen.getByText('Visível')).toBeTruthy();

    act(() => queryClient.setQueryData(queryKeys.session, guardian('bia')));

    expect(screen.queryByText('Visível')).toBeNull();
  });

  it('drops a toast that a screen of the previous person shows after the change', async () => {
    const queryClient = renderWith(guardian('ana'));
    act(() => queryClient.setQueryData(queryKeys.session, guardian('bia')));

    act(() => showFirstRender?.('Atrasada'));

    expect(screen.queryByText('Atrasada')).toBeNull();
  });

  it('keeps the toasts when the same person is checked again', async () => {
    const queryClient = renderWith(guardian('ana'));
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));

    act(() => queryClient.setQueryData(queryKeys.session, guardian('ana')));

    expect(screen.getByText('Visível')).toBeTruthy();
  });

  it('keeps the toasts of a sign-in that follows a signed-out state', async () => {
    const queryClient = renderWith({ status: 'SIGNED_OUT' });
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));

    act(() => queryClient.setQueryData(queryKeys.session, guardian('ana')));

    expect(screen.getByText('Visível')).toBeTruthy();
  });

  it('ends with the sign-out, before the next session check has answered', async () => {
    const queryClient = renderWith(guardian('ana'));
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));

    // What the sign-out does: the session is forgotten and asked again, and no answer comes.
    act(() => void queryClient.resetQueries({ queryKey: queryKeys.session }));
    act(() => showFirstRender?.('Atrasada'));

    expect(screen.queryByText('Visível')).toBeNull();
    expect(screen.queryByText('Atrasada')).toBeNull();
  });

  it('drops the toasts when the family of the same person is gone', async () => {
    const queryClient = renderWith(guardian('ana'));
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));

    act(() => queryClient.setQueryData(queryKeys.session, withoutFamily('ana')));

    expect(screen.queryByText('Visível')).toBeNull();
  });

  it('keeps the toasts when the person joins a family', async () => {
    const queryClient = renderWith(withoutFamily('ana'));
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));

    act(() => queryClient.setQueryData(queryKeys.session, guardian('ana')));

    expect(screen.getByText('Visível')).toBeTruthy();
  });
});
