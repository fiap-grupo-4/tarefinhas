import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './checkbox';

const meta = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  parameters: {
    docs: {
      description: {
        component: `Boolean field for independent toggles such as "repeat weekly". Use Switch for settings that apply immediately.

**Usage**

\`\`\`tsx
<Checkbox label="Repeat every week" checked={repeat} onCheckedChange={setRepeat} />
\`\`\``,
      },
    },
  },
  args: {
    label: 'Mark step as done',
    checked: false,
    onCheckedChange: () => {},
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};

export const Checked: Story = { args: { checked: true } };

export const WithError: Story = { args: { error: 'Confirm the step' } };

export const Disabled: Story = { args: { disabled: true } };
