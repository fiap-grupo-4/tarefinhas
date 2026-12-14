import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from './stepper';

const meta = {
  title: 'Forms/Stepper',
  component: Stepper,
  parameters: {
    docs: {
      description: {
        component: `Numeric input with increment and decrement buttons, clamped to min/max. Good for point values and step counts.

**Usage**

\`\`\`tsx
<Stepper label="Points" value={points} min={0} max={50} step={5} onValueChange={setPoints} />
\`\`\``,
      },
    },
  },
  args: {
    label: 'Points',
    value: 10,
    min: 0,
    max: 50,
    step: 5,
    onValueChange: () => {},
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AtMinimum: Story = { args: { value: 0 } };

export const Disabled: Story = { args: { disabled: true } };
