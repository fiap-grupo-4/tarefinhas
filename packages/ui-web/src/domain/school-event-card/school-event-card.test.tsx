import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { SchoolEventCard } from './school-event-card';

describe('SchoolEventCard', () => {
  it('renders kind, title, description and date', () => {
    render(
      <SchoolEventCard
        title="Science fair"
        kindLabel="Event"
        dateLabel="Friday, 10 AM"
        description="Bring the project poster"
      />,
    );

    expect(screen.getByText('Event')).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Science fair' })).toBeDefined();
    expect(screen.getByText('Bring the project poster')).toBeDefined();
    expect(screen.getByText('Friday, 10 AM')).toBeDefined();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <SchoolEventCard title="Science fair" kindLabel="Event" dateLabel="Friday" />,
    );
    expect(await axe.run(container)).toHaveNoViolations();
  });
});
