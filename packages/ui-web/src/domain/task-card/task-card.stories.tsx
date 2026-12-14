import type { Meta, StoryObj } from '@storybook/react-vite';
import { TaskCard } from './task-card';

const meta = {
  title: 'Domain/TaskCard',
  component: TaskCard,
  parameters: {
    docs: {
      description: {
        component: `The main task/occurrence card: icon, title, status pill, points and an optional contextual action. Becomes pressable when onPress is provided.

**Usage**

\`\`\`tsx
<TaskCard
  title="Brush teeth"
  iconName="bath"
  status="PENDING"
  statusLabel="Pending"
  points={10}
  pointsLabel="+10 pts"
  onPress={open}
/>
\`\`\``,
      },
    },
  },
  args: {
    title: 'Brush teeth',
    iconName: 'bath',
    status: 'PENDING',
    statusLabel: 'Pending',
    metaLabel: 'Morning routine',
    points: 10,
    pointsLabel: '+10 pts',
  },
} satisfies Meta<typeof TaskCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Submitted: Story = {
  args: {
    status: 'SUBMITTED',
    statusLabel: 'Submitted',
    actionLabel: 'Approve',
    onAction: () => {},
  },
};

export const Highlighted: Story = {
  args: { highlighted: true, onPress: () => {} },
};

export const Approved: Story = {
  args: { status: 'APPROVED', statusLabel: 'Approved' },
};
