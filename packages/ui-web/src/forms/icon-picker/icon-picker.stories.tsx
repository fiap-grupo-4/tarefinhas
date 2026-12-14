import type { Meta, StoryObj } from '@storybook/react-vite';
import { IconPicker } from './icon-picker';

const meta = {
  title: 'Forms/IconPicker',
  component: IconPicker,
  parameters: {
    docs: {
      description: {
        component: `Grid picker that lets the user choose an icon from a curated list — for example when creating a task template.

**Usage**

\`\`\`tsx
<IconPicker
  label="Task icon"
  options={['bath', 'bed-double', 'book-open', 'dumbbell']}
  value={icon}
  onValueChange={setIcon}
/>
\`\`\``,
      },
    },
  },
  args: {
    label: 'Task icon',
    value: 'star',
    options: ['star', 'gift', 'book-open', 'bed-double', 'utensils', 'shower-head'],
    onValueChange: () => {},
  },
} satisfies Meta<typeof IconPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };
