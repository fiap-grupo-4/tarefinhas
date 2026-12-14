import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';
import { resolveTheme } from '@app/tokens';
import { UiThemeProvider } from '../../theme/ui-theme-provider';
import { Skeleton } from './skeleton';

const theme = resolveTheme();

function Wrapper({ children }: { children: ReactNode }) {
  return <UiThemeProvider theme={theme}>{children}</UiThemeProvider>;
}

describe('Skeleton', () => {
  it('is hidden from assistive technology', async () => {
    await render(<Skeleton shape="rect" testID="sk" />, { wrapper: Wrapper });
    const skeleton = screen.getByTestId('sk', { includeHiddenElements: true });
    expect(skeleton.props.accessibilityElementsHidden).toBe(true);
  });

  it('applies custom dimensions', async () => {
    await render(<Skeleton shape="rect" width={120} height={48} testID="sk" />, {
      wrapper: Wrapper,
    });
    const style = screen.getByTestId('sk', { includeHiddenElements: true }).props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style;
    expect(flat.width).toBe(120);
    expect(flat.height).toBe(48);
  });
});
