import type { Meta, StoryObj } from '@storybook/react-native';
import { TopBar } from './top-bar';

const meta = {
  title: 'Navigation/TopBar',
  component: TopBar,
  args: {
    title: "Today's tasks",
  },
} satisfies Meta<typeof TopBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithBack: Story = {
  args: { onBack: () => {}, backLabel: 'Back' },
};

export const WithActions: Story = {
  args: {
    actions: [
      { accessibilityLabel: 'Notifications', iconName: 'bell', onPress: () => {} },
      { accessibilityLabel: 'Settings', iconName: 'settings', onPress: () => {} },
    ],
  },
};
