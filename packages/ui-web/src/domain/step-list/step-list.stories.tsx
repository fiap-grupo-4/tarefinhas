import type { Meta, StoryObj } from '@storybook/react-vite';
import { StepList } from './step-list';

const steps = [
  { id: 'a', label: 'Wet the toothbrush', done: true },
  { id: 'b', label: 'Brush for two minutes', done: false },
  { id: 'c', label: 'Rinse', done: false },
];

const meta = {
  title: 'Domain/StepList',
  component: StepList,
  parameters: {
    docs: {
      description: {
        component: `Ordered task steps showing done and current states. Pass onToggleStep to let the child check steps off.

**Usage**

\`\`\`tsx
<StepList
  steps={[{ id: 'a', label: 'Wet the toothbrush', done: true }]}
  currentStepId="b"
  onToggleStep={toggle}
  accessibilityLabel="Task steps"
/>
\`\`\``,
      },
    },
  },
  args: {
    steps,
    currentStepId: 'b',
    accessibilityLabel: 'Task steps',
  },
} satisfies Meta<typeof StepList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ReadOnly: Story = {};

export const Interactive: Story = {
  args: { onToggleStep: () => {} },
};
