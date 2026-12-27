import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button';

const meta = {
  title: 'Actions/Button',
  component: Button,
  parameters: {
    docs: {
      description: {
        component: `Primary action control. Use primary for the main action, secondary for alternatives, quiet for low-emphasis actions and danger for destructive ones. The child and large sizes give kids a bigger touch target.

**Usage**

\`\`\`tsx
<Button label="Save task" onPress={save} />
<Button iconName="plus" accessibilityLabel="Add task" onPress={add} />
\`\`\``,
      },
    },
  },
  args: {
    label: 'Save task',
    onPress: () => {},
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = { args: { variant: 'secondary' } };

export const Quiet: Story = { args: { variant: 'quiet' } };

export const Danger: Story = { args: { variant: 'danger', label: 'Delete task' } };

export const WithIcon: Story = { args: { iconName: 'plus' } };

export const Loading: Story = { args: { loading: true } };

export const Disabled: Story = { args: { disabled: true } };

export const ChildArea: Story = {
  args: { iconName: 'arrow-right', label: 'Start' },
  globals: { area: 'child' },
};
