import type { Meta, StoryObj } from '@storybook/react-native';
import { Toast } from '../toast/toast';
import { ToastViewport } from './toast-viewport';

const meta = {
  title: 'Feedback/ToastViewport',
  component: ToastViewport,
} satisfies Meta<typeof ToastViewport>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Stacked: Story = {
  args: {
    children: [
      <Toast key="a" message="Task approved" tone="success" />,
      <Toast key="b" message="New task assigned" tone="info" />,
    ],
  },
};
