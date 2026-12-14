import type { Meta, StoryObj } from '@storybook/react-native';
import { StatusPill } from './status-pill';

const meta = {
  title: 'Domain/StatusPill',
  component: StatusPill,
  args: {
    status: 'PENDING',
    label: 'Pending',
  },
} satisfies Meta<typeof StatusPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pending: Story = {};

export const InProgress: Story = { args: { status: 'IN_PROGRESS', label: 'In progress' } };

export const Submitted: Story = { args: { status: 'SUBMITTED', label: 'Submitted' } };

export const Approved: Story = { args: { status: 'APPROVED', label: 'Approved' } };

export const Returned: Story = { args: { status: 'RETURNED', label: 'Returned' } };

export const NotDone: Story = { args: { status: 'NOT_DONE', label: 'Not done' } };
