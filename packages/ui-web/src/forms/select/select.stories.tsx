import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select } from './select';

const meta = {
  title: 'Forms/Select',
  component: Select,
  parameters: {
    docs: {
      description: {
        component: `Dropdown for choosing one option among many, such as the child a task is assigned to.

**Usage**

\`\`\`tsx
<Select
  label="Child"
  options={children.map(c => ({ label: c.name, value: c.id }))}
  value={childId}
  onValueChange={setChildId}
/>
\`\`\``,
      },
    },
  },
  args: {
    label: 'Period',
    value: 'MORNING',
    options: [
      { label: 'Morning', value: 'MORNING' },
      { label: 'Afternoon', value: 'AFTERNOON' },
      { label: 'Night', value: 'NIGHT' },
    ],
    onValueChange: () => {},
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithError: Story = { args: { error: 'Choose a period' } };

export const Disabled: Story = { args: { disabled: true } };
