import type { ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { StepList } from './step-list';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

const steps = [
  { id: 'a', label: 'Wet the toothbrush', done: true },
  { id: 'b', label: 'Brush for two minutes', done: false },
  { id: 'c', label: 'Rinse', done: false },
];

describe('StepList', () => {
  it('renders all steps', async () => {
    await render(<StepList steps={steps} accessibilityLabel="Task steps" />, { wrapper: Wrapper });

    expect(screen.getByText('Wet the toothbrush')).toBeTruthy();
    expect(screen.getByText('Brush for two minutes')).toBeTruthy();
    expect(screen.getByText('Rinse')).toBeTruthy();
  });

  it('toggles a step when pressed', async () => {
    const onToggleStep = jest.fn();
    await render(
      <StepList steps={steps} onToggleStep={onToggleStep} accessibilityLabel="Task steps" />,
      { wrapper: Wrapper },
    );

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: /rinse/i }));
    expect(onToggleStep).toHaveBeenCalledWith('c');
  });
});
