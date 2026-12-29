// @vitest-environment jsdom
import { appError, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';
import { t } from '@app/i18n';
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/testing/render';
import { Page, QueryState, useAppQuery } from '.';

const offline = () => fail(appError('NETWORK_ERROR', 'offline'));

function Screen({ run }: { run: () => Promise<AppResult<string>> }) {
  const query = useAppQuery(['answer'], run);
  return (
    <Page title="Tela">
      <QueryState query={query}>{(answer) => <p>{answer}</p>}</QueryState>
    </Page>
  );
}

/** Fails at first, then answers each retry when the test says so. */
async function failedScreen() {
  let answer: (result: AppResult<string>) => void = () => {};
  let calls = 0;
  const run = () =>
    ++calls === 1
      ? Promise.resolve(offline())
      : new Promise<AppResult<string>>((resolve) => (answer = resolve));
  const view = renderApp(<Screen run={run} />);
  const retry = await screen.findByRole('button', { name: t('common.actions.tryAgain') });
  retry.focus();
  await view.user.keyboard('{Enter}');
  await waitFor(() => expect(calls).toBe(2));
  return { retry, answer: (result: AppResult<string>) => answer(result) };
}

describe('QueryState, trying again', () => {
  it('keeps the focus on the button when it fails again', async () => {
    const { retry, answer } = await failedScreen();
    expect(document.activeElement).toBe(retry);
    // Asking again can take long: the screen says so while the button stays.
    expect(screen.getByRole('status').textContent).toBe(t('common.states.loading'));
    answer(offline());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(retry);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('moves the focus to the heading when it works', async () => {
    const { answer } = await failedScreen();
    answer(ok('Pronto'));
    expect(await screen.findByText('Pronto')).toBeTruthy();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })),
    );
  });
});
