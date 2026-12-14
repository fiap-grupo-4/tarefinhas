import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToastViewport } from './toast-viewport';

describe('ToastViewport', () => {
  it('renders children inside a live region', () => {
    render(
      <ToastViewport>
        <p>Saved</p>
      </ToastViewport>,
    );

    const viewport = screen.getByText('Saved').parentElement;
    expect(viewport?.getAttribute('aria-live')).toBe('polite');
  });
});
