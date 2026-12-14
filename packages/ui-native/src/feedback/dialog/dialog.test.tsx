import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Dialog } from './dialog';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Dialog', () => {
  it('renders title and description when open', async () => {
    await render(
      <Dialog
        open
        title="Remove task"
        description="This cannot be undone"
        closeLabel="Close"
        onClose={() => {}}
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Remove task')).toBeTruthy();
    expect(screen.getByText('This cannot be undone')).toBeTruthy();
  });

  it('renders nothing when closed', async () => {
    await render(
      <Dialog open={false} title="Remove task" closeLabel="Close" onClose={() => {}} />,
      { wrapper: Wrapper },
    );

    expect(screen.queryByText('Remove task')).toBeNull();
  });

  it('marks the dialog as modal for assistive technology', async () => {
    await render(
      <Dialog open title="Remove task" closeLabel="Close" onClose={() => {}} testID="dialog" />,
      { wrapper: Wrapper },
    );

    expect(screen.getByTestId('dialog').props.accessibilityViewIsModal).toBe(true);
  });

  it('runs primary and secondary actions', async () => {
    const onPrimary = jest.fn();
    const onSecondary = jest.fn();
    await render(
      <Dialog
        open
        title="Remove task"
        closeLabel="Close"
        onClose={() => {}}
        primaryAction={{ label: 'Remove', onPress: onPrimary }}
        secondaryAction={{ label: 'Keep', onPress: onSecondary }}
      />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Remove' }));
    await user.press(screen.getByRole('button', { name: 'Keep' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(onSecondary).toHaveBeenCalledTimes(1);
  });
});
