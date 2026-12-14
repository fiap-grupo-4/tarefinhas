import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListItem } from './list-item';

const meta = {
  title: 'Navigation/ListItem',
  component: ListItem,
  parameters: {
    docs: {
      description: {
        component: `Row for navigable lists — profiles, settings, task entries — with optional leading icon or avatar and a trailing chevron. Becomes a button when onPress is provided.

**Usage**

\`\`\`tsx
<ListItem
  title="Brush teeth"
  description="Morning routine"
  leadingIconName="bath"
  onPress={openTask}
/>
\`\`\``,
      },
    },
  },
  args: {
    title: 'Brush teeth',
    description: 'Morning routine',
  },
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { onPress: () => {} },
};

export const WithLeadingIcon: Story = {
  args: { leadingIconName: 'bath', onPress: () => {} },
};

export const WithAvatar: Story = {
  args: { title: 'Ana Souza', description: 'Child', avatarName: 'Ana Souza', onPress: () => {} },
};

export const Static: Story = {
  args: { trailing: 'none' },
};
