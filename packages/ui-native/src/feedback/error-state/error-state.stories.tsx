import type { Meta, StoryObj } from '@storybook/react-native';
import { ErrorState } from './error-state';

const meta = {
  title: 'Feedback/ErrorState',
  component: ErrorState,
  args: {
    message: 'Could not open now. Shall we try again?',
    actionLabel: 'Try again',
    onAction: () => {},
  },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
