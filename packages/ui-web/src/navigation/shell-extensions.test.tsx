import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from '../forms/text-field/text-field';
import { SideNav } from './side-nav/side-nav';
import { TabBar } from './tab-bar/tab-bar';

describe('web shell support', () => {
  it('shows what the app puts above the groups', () => {
    render(
      <SideNav
        header={<span>brand</span>}
        groups={[]}
        activeKey=""
        onChange={() => {}}
        accessibilityLabel="Menu"
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Menu' }).textContent).toContain('brand');
  });

  it('says what a tab badge counts', () => {
    render(
      <TabBar
        items={[
          {
            key: 'queue',
            label: 'Queue',
            iconName: 'list',
            badgeLabel: '3',
            badgeDescription: 'waiting',
          },
        ]}
        activeKey=""
        onChange={() => {}}
        accessibilityLabel="Tabs"
      />,
    );
    expect(screen.getByRole('button', { name: /Queue.*3 waiting|3 waiting.*Queue/ })).toBeDefined();
  });

  it('can spell out that a field is required', () => {
    render(
      <TextField
        label="Name"
        value=""
        onChangeText={() => {}}
        required
        requiredMark="(required)"
      />,
    );
    const field = screen.getByLabelText('Name (required)') as HTMLInputElement;
    expect(field.required).toBe(true);
  });
});
