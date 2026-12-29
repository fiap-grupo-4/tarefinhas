import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

describe('Dialog', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <Dialog open={false} title="Remove task" closeLabel="Close" onClose={() => {}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('exposes an accessible modal dialog', () => {
    render(
      <Dialog
        open
        title="Remove task"
        description="This cannot be undone"
        closeLabel="Close"
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('stays open when the second press of a double click lands on the scrim', () => {
    const onClose = vi.fn();
    render(<Dialog open title="Remove task" closeLabel="Close" onClose={onClose} />);
    const scrim = screen.getByRole('dialog').parentElement as HTMLElement;

    // A double click on the button that opened the dialog presses the scrim with detail 2.
    fireEvent.mouseDown(scrim, { detail: 2 });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(scrim, { detail: 1 });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    render(<Dialog open title="Remove task" closeLabel="Close" onClose={onClose} />);

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('moves focus into the dialog and restores it on close', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <Dialog
            open={open}
            title="Remove task"
            closeLabel="Close"
            onClose={() => setOpen(false)}
          />
        </>
      );
    }
    render(<Harness />);

    const openButton = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(openButton);

    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(openButton);
  });

  it('traps tab focus inside the dialog', async () => {
    render(
      <Dialog
        open
        title="Remove task"
        closeLabel="Close"
        onClose={() => {}}
        primaryAction={{ label: 'Remove', onPress: () => {} }}
      />,
    );

    const closeButton = screen.getByRole('button', { name: 'Close' });
    const removeButton = screen.getByRole('button', { name: 'Remove' });
    closeButton.focus();

    await userEvent.tab();
    expect(document.activeElement).toBe(removeButton);

    await userEvent.tab();
    expect(document.activeElement).toBe(closeButton);
  });

  it('runs primary and secondary actions', async () => {
    const onPrimary = vi.fn();
    const onSecondary = vi.fn();
    render(
      <Dialog
        open
        title="Remove task"
        closeLabel="Close"
        onClose={() => {}}
        primaryAction={{ label: 'Remove', onPress: onPrimary }}
        secondaryAction={{ label: 'Keep', onPress: onSecondary }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(onPrimary).toHaveBeenCalledOnce();
    expect(onSecondary).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Dialog
        open
        title="Remove task"
        description="This cannot be undone"
        closeLabel="Close"
        onClose={() => {}}
        primaryAction={{ label: 'Remove', onPress: () => {} }}
      />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
