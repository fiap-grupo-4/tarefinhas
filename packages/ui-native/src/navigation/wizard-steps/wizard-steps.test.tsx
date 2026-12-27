import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { WizardSteps } from './wizard-steps';

const theme = resolveTheme({}, {}, 'guardian');

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('WizardSteps', () => {
  it('labels each step with its state', async () => {
    await render(
      <WizardSteps
        accessibilityLabel="Setup steps"
        steps={[
          { id: 'child', label: 'Child', state: 'done', stateLabel: 'done' },
          { id: 'routine', label: 'Routine', state: 'current', stateLabel: 'current step' },
        ]}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByLabelText('Routine (current step)')).toBeTruthy();
  });
});
