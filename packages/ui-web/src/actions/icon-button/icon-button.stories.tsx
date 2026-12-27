import type { Meta, StoryObj } from '@storybook/react-vite';
import { IconButton } from './icon-button';

const meta = {
  title: 'Actions/IconButton',
  component: IconButton,
  parameters: {
    docs: {
      description: {
        component: `Icon-only action button for compact toolbars and card headers. Always provide accessibilityLabel — it is the only accessible name.

**Usage**

\`\`\`tsx
<IconButton iconName="pencil" accessibilityLabel="Edit task" onPress={edit} />
\`\`\``,
      },
    },
  },
  args: {
    accessibilityLabel: 'Add',
    iconName: 'plus',
    onPress: () => {},
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Quiet: Story = {};

export const Primary: Story = { args: { variant: 'primary' } };

export const Secondary: Story = { args: { variant: 'secondary' } };

export const Danger: Story = {
  args: { variant: 'danger', iconName: 'trash', accessibilityLabel: 'Delete' },
};

export const ChildArea: Story = {
  args: { iconName: 'arrow-left', accessibilityLabel: 'Back' },
  globals: { area: 'child' },
};
