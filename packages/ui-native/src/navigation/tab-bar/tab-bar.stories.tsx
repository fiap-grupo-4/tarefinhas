import type { Meta, StoryObj } from '@storybook/react-native';
import { TabBar } from './tab-bar';

const items = [
  { key: 'home', label: 'Home', iconName: 'home' },
  { key: 'tasks', label: 'Tasks', iconName: 'check', badgeLabel: '3' },
  { key: 'rewards', label: 'Rewards', iconName: 'gift' },
];

const meta = {
  title: 'Navigation/TabBar',
  component: TabBar,
  args: {
    items,
    activeKey: 'home',
    accessibilityLabel: 'Main navigation',
    onChange: () => {},
  },
} satisfies Meta<typeof TabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithBadge: Story = { args: { activeKey: 'tasks' } };
