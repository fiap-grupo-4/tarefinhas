import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { SkillMeter } from './skill-meter';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('SkillMeter', () => {
  it('renders name, level and progress', async () => {
    await render(
      <SkillMeter
        name="Reading"
        iconName="book-open"
        level={3}
        progress={40}
        max={100}
        valueText="40 of 100"
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText('Reading')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByLabelText('Reading').props.accessibilityRole).toBe('progressbar');
  });
});
