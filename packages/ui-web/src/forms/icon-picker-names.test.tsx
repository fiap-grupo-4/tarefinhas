import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IconPicker } from './icon-picker/icon-picker';

describe('IconPicker with names', () => {
  it('draws the name under the circle of the icon, not inside it', () => {
    render(
      <IconPicker
        label="Avatar"
        options={['dog']}
        optionLabels={{ dog: 'Dog' }}
        value="dog"
        onValueChange={() => {}}
      />,
    );
    const [circle, name] = [...screen.getByRole('radio', { name: 'Dog' }).children];
    expect(circle?.querySelector('svg')).not.toBeNull();
    expect(circle?.textContent).toBe('');
    expect(name?.textContent).toBe('Dog');
  });
});
