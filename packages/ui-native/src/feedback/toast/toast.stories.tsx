import type { Meta, StoryObj } from '@storybook/react-native';
import { Toast } from './toast';

const meta = {
  title: 'Feedback/Toast',
  component: Toast,
  args: {
    message: 'Task approved',
    tone: 'success',
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const Info: Story = { args: { tone: 'info', message: 'New task assigned' } };

export const Attention: Story = {
  args: { tone: 'attention', message: 'A task is waiting for review' },
};

export const Warning: Story = {
  args: { tone: 'warning', message: 'The day is almost over' },
};

export const Danger: Story = { args: { tone: 'danger', message: 'Could not save the task' } };

export const WithAction: Story = {
  args: { actionLabel: 'Undo', onAction: () => {} },
};
