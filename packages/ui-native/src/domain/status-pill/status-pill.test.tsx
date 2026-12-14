import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { StatusPill } from './status-pill';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('StatusPill', () => {
  it('covers every occurrence status', async () => {
    const statuses = [
      'PENDING',
      'IN_PROGRESS',
      'SUBMITTED',
      'APPROVED',
      'RETURNED',
      'NOT_DONE',
    ] as const;

    await render(
      <>
        {statuses.map((status) => (
          <StatusPill key={status} status={status} label={status} />
        ))}
      </>,
      { wrapper: Wrapper },
    );

    for (const status of statuses) {
      expect(screen.getByText(status)).toBeTruthy();
    }
  });
});
