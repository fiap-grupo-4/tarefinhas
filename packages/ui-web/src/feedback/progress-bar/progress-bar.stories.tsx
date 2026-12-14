import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProgressBar } from './progress-bar';

const meta = {
  title: 'Feedback/ProgressBar',
  component: ProgressBar,
  parameters: {
    docs: {
      description: {
        component: `Linear progress indicator with an accessible label and optional value text for precise announcements.

**Usage**

\`\`\`tsx
<ProgressBar value={3} max={5} label="Tasks done" valueText="3 of 5" />
\`\`\``,
      },
    },
  },
  args: {
    value: 3,
    max: 5,
    label: 'Tasks done',
    valueText: '3 of 5',
  },
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Partial: Story = {};

export const Empty: Story = { args: { value: 0, valueText: '0 of 5' } };

export const Full: Story = { args: { value: 5, valueText: '5 of 5' } };
