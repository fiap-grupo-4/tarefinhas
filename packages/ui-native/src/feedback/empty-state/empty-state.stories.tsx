import type { Meta, StoryObj } from '@storybook/react-native';
import { EmptyState } from './empty-state';

const meta = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  args: {
    title: 'No tasks yet',
    description: 'Create the first task and assign it to a child.',
    iconName: 'notebook-pen',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: { actionLabel: 'Create task', onAction: () => {} },
};
