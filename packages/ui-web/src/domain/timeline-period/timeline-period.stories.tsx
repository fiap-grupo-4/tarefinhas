import type { Meta, StoryObj } from '@storybook/react-vite';
import { TaskCard } from '../task-card/task-card';
import { TimelinePeriod } from './timeline-period';

const meta = {
  title: 'Domain/TimelinePeriod',
  component: TimelinePeriod,
  parameters: {
    docs: {
      description: {
        component: `Groups tasks under a period heading — morning, afternoon or night — with an optional progress summary.

**Usage**

\`\`\`tsx
<TimelinePeriod period="MORNING" label="Morning" summaryLabel="2 of 3 done">
  <TaskCard ... />
</TimelinePeriod>
\`\`\``,
      },
    },
  },
  args: {
    period: 'MORNING',
    label: 'Morning',
    summaryLabel: '2 of 3 done',
  },
} satisfies Meta<typeof TimelinePeriod>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithTasks: Story = {
  args: {
    children: [
      <TaskCard
        key="a"
        title="Brush teeth"
        iconName="bath"
        status="APPROVED"
        statusLabel="Approved"
        points={10}
        pointsLabel="+10 pts"
      />,
      <TaskCard
        key="b"
        title="Make the bed"
        iconName="bed-double"
        status="PENDING"
        statusLabel="Pending"
        points={5}
        pointsLabel="+5 pts"
      />,
    ],
  },
};

export const Afternoon: Story = {
  args: { period: 'AFTERNOON', label: 'Afternoon' },
};

export const Night: Story = {
  args: { period: 'NIGHT', label: 'Night' },
};
