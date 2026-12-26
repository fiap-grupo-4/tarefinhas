import type { Meta, StoryObj } from '@storybook/react-native';
import { WizardSteps } from './wizard-steps';

const meta = {
  title: 'Navigation/WizardSteps',
  component: WizardSteps,
  args: {
    accessibilityLabel: 'Setup steps',
    steps: [
      { id: 'child', label: 'Child', state: 'done', stateLabel: 'done' },
      { id: 'routine', label: 'Routine', state: 'current', stateLabel: 'current step' },
      { id: 'review', label: 'Review', state: 'upcoming' },
    ],
  },
} satisfies Meta<typeof WizardSteps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
