// @vitest-environment jsdom
import { appError } from '@app/application';
import { createUseCases } from '@app/application/testing';
import { fail } from '@app/domain';
import { t } from '@app/i18n';
import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations, guardianBackend, renderApp } from '@/testing/render';
import { RewardsScreen } from '.';

// A device away from the family, so that a date read in the device zone shows.
vi.hoisted(() => {
  process.env.TZ = 'Asia/Tokyo';
});

const button = (name: string) => screen.getByRole('button', { name });

/** The sample family with Lia waiting for the film she traded 30 points for. */
async function withRedemption() {
  const sample = guardianBackend();
  const { backend, children, rewardId } = sample;
  backend.ledger.push({
    childId: children.lia,
    amount: 50,
    reason: 'CREDIT_APPROVAL',
    referenceId: backend.uuid(),
  });
  backend.activeChildId = children.lia;
  const requested = await createUseCases(backend).store.requestRedemption.execute({
    childId: children.lia,
    rewardId,
  });
  if (!requested.success) throw new Error(requested.error.code);
  backend.activeChildId = undefined;
  return { ...sample, redemptionId: requested.data.redemptionId };
}

const what = { what: 'Escolher o filme', kid: 'Lia' };
const deliverName = t('parents.rewards.deliverNamed', what);
const cancelName = t('parents.rewards.cancelNamed', what);
const deliveries = () => screen.getByRole('region', { name: t('parents.rewards.toDeliver') });
const focusedText = () => document.activeElement?.textContent;

describe('RewardsScreen, redemptions', () => {
  it('delivers a redemption once and leaves the focus on the section', async () => {
    const { backend, redemptionId } = await withRedemption();
    const view = renderApp(<RewardsScreen />, { backend });
    await view.user.dblClick(await screen.findByRole('button', { name: deliverName }));
    expect(await screen.findByText(t('parents.rewards.delivered', what))).toBeTruthy();
    expect(backend.redemptions.get(redemptionId)?.status).toBe('DELIVERED');
    expect(await screen.findByText(t('parents.rewards.emptyDeliveries'))).toBeTruthy();
    expect(focusedText()).toBe(t('parents.rewards.toDeliver'));
  });

  it('cancels only after confirmation and says the new balance', async () => {
    const { backend, children, redemptionId } = await withRedemption();
    const view = renderApp(<RewardsScreen />, { backend });
    await view.user.click(await screen.findByRole('button', { name: cancelName }));
    await view.user.click(button(t('parents.rewards.cancelKeep')));
    expect(backend.redemptions.get(redemptionId)?.status).toBe('REQUESTED');
    expect(document.activeElement).toBe(button(cancelName));

    await view.user.click(button(cancelName));
    await view.user.click(button(t('parents.rewards.cancelConfirm')));
    const message = t('parents.rewards.cancelled', { kid: 'Lia', points: 30, balance: 50 });
    expect(await screen.findByText(message)).toBeTruthy();
    expect(backend.balance(children.lia)).toBe(50);
    await waitFor(() => expect(focusedText()).toBe(t('parents.rewards.toDeliver')));
  });

  it('shows why a delivery did not go through and lets the guardian try again', async () => {
    const { backend } = await withRedemption();
    const deliver = backend.redemptionGateway.deliver;
    backend.redemptionGateway.deliver = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<RewardsScreen />, { backend });
    await view.user.click(await screen.findByRole('button', { name: deliverName }));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.redemptionGateway.deliver = deliver;
    await view.user.click(button(deliverName));
    expect(await screen.findByText(t('parents.rewards.delivered', what))).toBeTruthy();
  });

  it('sends one command when the button is pressed twice before the screen redraws', async () => {
    const { backend } = await withRedemption();
    const deliver = vi.spyOn(backend.redemptionGateway, 'deliver');
    renderApp(<RewardsScreen />, { backend });
    const pressed = await screen.findByRole('button', { name: deliverName });
    act(() => {
      pressed.click();
      pressed.click();
    });
    expect(await screen.findByText(t('parents.rewards.delivered', what))).toBeTruthy();
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it('dates a request in the zone of the family, not of the device', async () => {
    const { backend, redemptionId } = await withRedemption();
    const redemption = backend.redemptions.get(redemptionId)!;
    backend.redemptions.set(redemptionId, { ...redemption, requestedAt: '2026-12-20T02:30:00Z' });
    renderApp(<RewardsScreen />, { backend });
    expect(await screen.findByText(/19 de dezembro às 23:30/)).toBeTruthy();
  });

  it('announces why a cancellation did not go through', async () => {
    const { backend } = await withRedemption();
    backend.redemptionGateway.cancel = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<RewardsScreen />, { backend });
    await view.user.click(await screen.findByRole('button', { name: cancelName }));
    await view.user.click(button(t('parents.rewards.cancelConfirm')));
    const dialog = screen.getByRole('dialog');
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain(t('errors.NETWORK_ERROR'));
  });

  it('shows one request at a time and no catalogue in simple mode', async () => {
    const { backend } = await withRedemption();
    renderApp(<RewardsScreen />, { backend, complexity: 'simple' });
    expect(await screen.findByRole('button', { name: deliverName })).toBeTruthy();
    expect(screen.queryByRole('button', { name: cancelName })).toBeNull();
    expect(screen.queryByText(t('parents.rewards.experiences'))).toBeNull();
  });
});

describe('RewardsScreen, experiences', () => {
  it('creates an experience after showing what is wrong beside each field', async () => {
    const view = renderApp(<RewardsScreen />);
    await view.user.click(await screen.findByRole('button', { name: t('parents.rewards.new') }));
    const title = screen.getByRole('textbox', { name: t('parents.rewards.nameRequired') });
    const cost = screen.getByRole('textbox', { name: t('parents.rewards.costLabel') });
    await view.user.type(cost, '0');
    await view.user.click(button(t('parents.rewards.save')));
    expect(await screen.findByText(t('parents.rewards.titleInvalid'))).toBeTruthy();
    expect(screen.getByText(t('parents.rewards.costInvalid'))).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(title));

    await view.user.type(title, 'Piquenique');
    await view.user.clear(cost);
    await view.user.type(cost, '80');
    await view.user.click(button(t('parents.rewards.save')));
    expect(await screen.findByText('Piquenique')).toBeTruthy();
    expect([...view.backend.rewards.values()].at(-1)).toMatchObject({ cost: 80, icon: 'gift' });
    expect(document.activeElement).toBe(button(t('parents.rewards.new')));
  });

  it('edits an experience keeping its icon, and archives it after confirmation', async () => {
    const { backend, rewardId } = guardianBackend();
    const view = renderApp(<RewardsScreen />, { backend });
    const name = 'Escolher o filme';
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.rewards.editName', { name }) }),
    );
    const cost = screen.getByRole('textbox', { name: t('parents.rewards.costLabel') });
    await view.user.clear(cost);
    await view.user.type(cost, '45');
    await view.user.click(button(t('parents.rewards.save')));
    const price = t('parents.rewards.points', { points: 45 });
    expect(await screen.findByRole('img', { name: price })).toBeTruthy();
    expect(backend.rewards.get(rewardId)?.icon).toBe('film');

    await view.user.click(button(t('parents.rewards.archiveName', { name })));
    const dialog = screen.getByRole('dialog');
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.rewards.archive') }),
    );
    expect(await screen.findByText(t('parents.rewards.emptyCatalog'))).toBeTruthy();
    expect(backend.rewards.get(rewardId)?.archived).toBe(true);
  });

  it('announces why an experience was not archived', async () => {
    const { backend } = guardianBackend();
    backend.rewardRepository.save = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<RewardsScreen />, { backend });
    const name = 'Escolher o filme';
    await view.user.click(
      await screen.findByRole('button', { name: t('parents.rewards.archiveName', { name }) }),
    );
    const dialog = screen.getByRole('dialog');
    await view.user.click(
      within(dialog).getByRole('button', { name: t('parents.rewards.archive') }),
    );
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain(t('errors.NETWORK_ERROR'));
  });

  it('offers to try again when the store does not load', async () => {
    const { backend } = guardianBackend();
    const list = backend.rewardRepository.list;
    backend.rewardRepository.list = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<RewardsScreen />, { backend });
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    backend.rewardRepository.list = list;
    await view.user.click(button(t('common.actions.tryAgain')));
    expect(await screen.findByText('Escolher o filme')).toBeTruthy();
    expect(within(deliveries()).getByText(t('parents.rewards.emptyDeliveries'))).toBeTruthy();
  });

  it('has no accessibility violations with a request and the form open', async () => {
    const { backend } = await withRedemption();
    const view = renderApp(<RewardsScreen />, { backend });
    await screen.findByRole('button', { name: deliverName });
    await view.user.click(button(t('parents.rewards.new')));
    await expectNoAxeViolations(view.container);
  });
});

describe('RewardsScreen, offline', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('refuses to deliver or cancel at once, leaving the request as it was', async () => {
    const { backend, redemptionId } = await withRedemption();
    const view = renderApp(<RewardsScreen />, { backend });
    await view.user.click(await screen.findByRole('button', { name: cancelName }));
    onlineManager.setOnline(false);
    await view.user.click(button(t('parents.rewards.cancelConfirm')));
    const dialog = screen.getByRole('dialog');
    expect((await within(dialog).findByRole('alert')).textContent).toContain(
      t('errors.NETWORK_ERROR'),
    );
    await view.user.click(button(t('parents.rewards.cancelKeep')));
    await view.user.click(button(deliverName));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(backend.redemptions.get(redemptionId)?.status).toBe('REQUESTED');
  });
});

describe('RewardsScreen, a refusal that takes the request away', () => {
  async function refused(action: 'deliver' | 'cancel') {
    const { backend, redemptionId } = await withRedemption();
    backend.redemptionGateway[action] = async () => {
      const redemption = backend.redemptions.get(redemptionId)!;
      backend.redemptions.set(redemptionId, { ...redemption, status: 'CANCELLED' });
      return fail(appError('INVALID_TRANSITION', 'resolved elsewhere'));
    };
    return renderApp(<RewardsScreen />, { backend });
  }

  async function expectFocusOnTheReason() {
    await waitFor(() => expect(screen.queryByRole('button', { name: deliverName })).toBeNull());
    await waitFor(() => expect(focusedText()).toBe(t('errors.INVALID_TRANSITION')));
  }

  it('moves the focus to the reason when delivering', async () => {
    const view = await refused('deliver');
    await view.user.click(await screen.findByRole('button', { name: deliverName }));
    await expectFocusOnTheReason();
  });

  it('closes the dialog and moves the focus to the reason when cancelling', async () => {
    const view = await refused('cancel');
    await view.user.click(await screen.findByRole('button', { name: cancelName }));
    await view.user.click(button(t('parents.rewards.cancelConfirm')));
    await expectFocusOnTheReason();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not bring the old dialog back when another request is delivered', async () => {
    const { backend, children, rewardId } = await withRedemption();
    backend.ledger.push({
      childId: children.lia,
      amount: 30,
      reason: 'CREDIT_APPROVAL',
      referenceId: backend.uuid(),
    });
    backend.activeChildId = children.lia;
    await createUseCases(backend).store.requestRedemption.execute({
      childId: children.lia,
      rewardId,
    });
    backend.activeChildId = undefined;
    backend.redemptionGateway.cancel = async (id) => {
      const redemption = backend.redemptions.get(id)!;
      backend.redemptions.set(id, { ...redemption, status: 'CANCELLED' });
      return fail(appError('INVALID_TRANSITION', 'resolved elsewhere'));
    };
    // Held back, so that the screen is seen while the delivery is on its way.
    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    const deliver = backend.redemptionGateway.deliver;
    backend.redemptionGateway.deliver = async (...input) => {
      await held;
      return deliver(...input);
    };
    const view = renderApp(<RewardsScreen />, { backend });
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: cancelName })).toHaveLength(2),
    );
    await view.user.click(screen.getAllByRole('button', { name: cancelName })[0]!);
    await view.user.click(button(t('parents.rewards.cancelConfirm')));
    await waitFor(() => expect(focusedText()).toBe(t('errors.INVALID_TRANSITION')));
    await view.user.click(button(deliverName));
    expect(screen.queryByRole('dialog')).toBeNull();
    answer();
    expect(await screen.findByText(t('parents.rewards.delivered', what))).toBeTruthy();
    expect([...backend.redemptions.values()].map(({ status }) => status).sort()).toEqual([
      'CANCELLED',
      'DELIVERED',
    ]);
  });
});

describe('RewardsScreen, field errors', () => {
  it('drops each message as its field is corrected', async () => {
    const view = renderApp(<RewardsScreen />);
    await view.user.click(await screen.findByRole('button', { name: t('parents.rewards.new') }));
    await view.user.click(button(t('parents.rewards.save')));
    expect(screen.getByText(t('parents.rewards.titleInvalid'))).toBeTruthy();
    expect(screen.getByText(t('parents.rewards.costInvalid'))).toBeTruthy();
    const name = screen.getByRole('textbox', { name: t('parents.rewards.nameRequired') });
    await view.user.type(name, 'P');
    expect(screen.queryByText(t('parents.rewards.titleInvalid'))).toBeNull();
    expect(screen.getByText(t('parents.rewards.costInvalid'))).toBeTruthy();
    await view.user.type(
      screen.getByRole('textbox', { name: t('parents.rewards.costLabel') }),
      '1',
    );
    expect(screen.queryByText(t('parents.rewards.costInvalid'))).toBeNull();
  });
});

/** A promise the test resolves when it wants the pending call to go on. */
function gate() {
  let open = () => {};
  const closed = new Promise<void>((resolve) => (open = resolve));
  return { closed, open: () => open() };
}

const failLater = (answer: Promise<void>) => async () => {
  await answer;
  return fail(appError('NETWORK_ERROR', 'offline'));
};

function expectRunningButFocused(pressed: HTMLElement) {
  expect((pressed as HTMLButtonElement).disabled).toBe(false);
  expect(pressed.getAttribute('aria-busy')).toBe('true');
  expect(document.activeElement).toBe(pressed);
}

describe('RewardsScreen, slow actions that fail', () => {
  it('keeps the focus on the button of the form', async () => {
    const { backend } = guardianBackend();
    const answer = gate();
    const save = vi.fn(failLater(answer.closed));
    backend.rewardRepository.save = save;
    const view = renderApp(<RewardsScreen />, { backend });
    await view.user.click(await screen.findByRole('button', { name: t('parents.rewards.new') }));
    await view.user.type(
      screen.getByRole('textbox', { name: t('parents.rewards.nameRequired') }),
      'Piquenique',
    );
    await view.user.type(
      screen.getByRole('textbox', { name: t('parents.rewards.costLabel') }),
      '10',
    );
    const pressed = button(t('parents.rewards.save'));
    pressed.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expectRunningButFocused(pressed));
    await view.user.keyboard('{Enter}');
    answer.open();
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
    expect(document.activeElement).toBe(pressed);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus inside the dialog, which still closes with Escape', async () => {
    const { backend } = await withRedemption();
    const answer = gate();
    backend.redemptionGateway.cancel = failLater(answer.closed);
    const view = renderApp(<RewardsScreen />, { backend });
    const opener = await screen.findByRole('button', { name: cancelName });
    await view.user.click(opener);
    const confirm = button(t('parents.rewards.cancelConfirm'));
    confirm.focus();
    await view.user.keyboard('{Enter}');
    await waitFor(() => expectRunningButFocused(confirm));
    answer.open();
    const dialog = screen.getByRole('dialog');
    await within(dialog).findByRole('alert');
    expect(document.activeElement).toBe(confirm);
    await view.user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await view.user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('blocks the other buttons without taking them out of reach', async () => {
    const { backend } = await withRedemption();
    backend.redemptionGateway.deliver = failLater(gate().closed);
    const view = renderApp(<RewardsScreen />, { backend });
    const deliver = await screen.findByRole('button', { name: deliverName });
    await view.user.click(deliver);
    const other = button(cancelName) as HTMLButtonElement;
    await waitFor(() => expect(other.getAttribute('aria-disabled')).toBe('true'));
    expect(other.disabled).toBe(false);
    expect(other.getAttribute('aria-busy')).toBeNull();
    expect(deliver.getAttribute('aria-busy')).toBe('true');
  });
});

describe('RewardsScreen, while the list is still being read again', () => {
  function withStuckRefresh(view: ReturnType<typeof renderApp>) {
    vi.spyOn(view.queryClient, 'invalidateQueries').mockImplementation(() => new Promise(() => {}));
  }

  it('says why a delivery failed', async () => {
    const { backend } = await withRedemption();
    backend.redemptionGateway.deliver = async () => fail(appError('NETWORK_ERROR', 'offline'));
    const view = renderApp(<RewardsScreen />, { backend });
    withStuckRefresh(view);
    await view.user.click(await screen.findByRole('button', { name: deliverName }));
    expect(await screen.findByText(t('errors.NETWORK_ERROR'))).toBeTruthy();
  });

  it('says it was delivered and takes the request out, so it cannot be sent again', async () => {
    const { backend } = await withRedemption();
    const view = renderApp(<RewardsScreen />, { backend });
    withStuckRefresh(view);
    await view.user.click(await screen.findByRole('button', { name: deliverName }));
    expect(await screen.findByText(t('parents.rewards.delivered', what))).toBeTruthy();
    expect(screen.queryByRole('button', { name: deliverName })).toBeNull();
  });
});
