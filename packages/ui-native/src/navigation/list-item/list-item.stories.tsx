import type { Meta, StoryObj } from '@storybook/react-native';
import { ListItem } from './list-item';

const meta = {
  title: 'Navigation/ListItem',
  component: ListItem,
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
