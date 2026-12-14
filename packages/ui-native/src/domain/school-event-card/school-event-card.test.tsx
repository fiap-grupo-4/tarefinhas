import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { SchoolEventCard } from './school-event-card';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('SchoolEventCard', () => {
  it('renders kind, title, description and date', async () => {
    await render(
      <SchoolEventCard
        title="Science fair"
        kindLabel="Event"
        dateLabel="Friday, 10 AM"
        description="Bring the project poster"
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Event')).toBeTruthy();
    expect(screen.getByText('Science fair')).toBeTruthy();
    expect(screen.getByText('Bring the project poster')).toBeTruthy();
    expect(screen.getByText('Friday, 10 AM')).toBeTruthy();
  });
});
