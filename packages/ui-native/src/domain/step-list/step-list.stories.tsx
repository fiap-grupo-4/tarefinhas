import type { Meta, StoryObj } from '@storybook/react-native';
import { StepList } from './step-list';

const steps = [
  { id: 'a', label: 'Wet the toothbrush', done: true },
  { id: 'b', label: 'Brush for two minutes', done: false },
  { id: 'c', label: 'Rinse', done: false },
];

const meta = {
  title: 'Domain/StepList',
  component: StepList,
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
