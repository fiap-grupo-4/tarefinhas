import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { TimelinePeriod } from './timeline-period';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('TimelinePeriod', () => {
  it('renders label, summary and children', async () => {
    await render(
      <TimelinePeriod period="MORNING" label="Morning" summaryLabel="2 of 3 done">
        <Text>Task list</Text>
      </TimelinePeriod>,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Morning')).toBeTruthy();
    expect(screen.getByText('2 of 3 done')).toBeTruthy();
    expect(screen.getByText('Task list')).toBeTruthy();
  });
});
