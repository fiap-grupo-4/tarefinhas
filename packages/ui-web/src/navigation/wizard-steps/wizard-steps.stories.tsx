import type { Meta, StoryObj } from '@storybook/react-vite';
import { WizardSteps } from './wizard-steps';

const meta = {
  title: 'Navigation/WizardSteps',
  component: WizardSteps,
  parameters: {
    docs: {
      description: {
        component: `Steps of a guided form. Done steps show a check, the current step is filled with the focus color, and every state has a hidden text label.

**Usage**

\`\`\`tsx
<WizardSteps steps={steps} accessibilityLabel="Passos do cadastro" />
\`\`\``,
      },
    },
  },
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
