import type { Meta, StoryObj } from '@storybook/react-native';
import { SchoolEventCard } from './school-event-card';

const meta = {
  title: 'Domain/SchoolEventCard',
  component: SchoolEventCard,
  args: {
    title: 'Science fair',
    kindLabel: 'Event',
    dateLabel: 'Friday, 10 AM',
    description: 'Bring the project poster.',
  },
} satisfies Meta<typeof SchoolEventCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Reminder: Story = {
  args: {
    title: 'Math test',
    kindLabel: 'Test',
    dateLabel: 'Monday',
    description: 'Chapters 4 and 5.',
  },
};
