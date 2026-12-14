import type { Meta, StoryObj } from '@storybook/react-native';
import { Dialog } from './dialog';

const meta = {
  title: 'Feedback/Dialog',
  component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirmation: Story = {
  args: {
    open: true,
    title: 'Approve all?',
    description: 'Every submitted task will be approved.',
    closeLabel: 'Close',
    onClose: () => {},
    primaryAction: { label: 'Approve', onPress: () => {} },
    secondaryAction: { label: 'Cancel', onPress: () => {} },
  },
};

export const Info: Story = {
  args: {
    open: true,
    title: 'New feature',
    description: 'You can now assign tasks for the whole week.',
    closeLabel: 'Close',
    onClose: () => {},
    primaryAction: { label: 'Got it', onPress: () => {} },
  },
};
