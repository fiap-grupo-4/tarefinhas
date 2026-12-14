import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from './switch';

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  parameters: {
    docs: {
      description: {
        component: `Toggle for preferences that take effect immediately, like enabling sounds or notifications.

**Usage**

\`\`\`tsx
<Switch label="Enable sounds" value={sounds} onValueChange={setSounds} />
\`\`\``,
      },
    },
  },
  args: {
    label: 'Enable sounds',
    value: false,
    onValueChange: () => {},
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { value: true } };

export const Disabled: Story = { args: { disabled: true } };
