import type { Meta, StoryObj } from '@storybook/react-vite';
import { TimeField } from './time-field';

const meta = {
  title: 'Forms/TimeField',
  component: TimeField,
  parameters: {
    docs: {
      description: {
        component: `Time input formatted as HH:mm for schedules and routines.

**Usage**

\`\`\`tsx
<TimeField label="Start time" value={time} onValueChange={setTime} />
\`\`\``,
      },
    },
  },
  args: {
    label: 'Start time',
    value: '07:30',
    onValueChange: () => {},
  },
} satisfies Meta<typeof TimeField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { value: '' } };

export const Disabled: Story = { args: { disabled: true } };
