import type { Meta, StoryObj } from '@storybook/react-vite';
import { VisualTimer } from './visual-timer';

const meta = {
  title: 'Domain/VisualTimer',
  component: VisualTimer,
  parameters: {
    docs: {
      description: {
        component: `Countdown-style progress bar for timed tasks. Keep valueText child-friendly, e.g. "1 minute left".

**Usage**

\`\`\`tsx
<VisualTimer
  totalSeconds={120}
  remainingSeconds={60}
  label="Time left"
  valueText="1 minute left"
/>
\`\`\``,
      },
    },
  },
  args: {
    totalSeconds: 120,
    remainingSeconds: 60,
    label: 'Time left',
    valueText: '1 minute left',
  },
} satisfies Meta<typeof VisualTimer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Half: Story = {};

export const AlmostDone: Story = {
  args: { remainingSeconds: 10, valueText: '10 seconds left' },
};

export const Finished: Story = {
  args: { remainingSeconds: 0, valueText: 'Time is up' },
};
