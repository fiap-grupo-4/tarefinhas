import type { Meta, StoryObj } from '@storybook/react-native';
import { SideNav } from './side-nav';

const meta = {
  title: 'Navigation/SideNav',
  component: SideNav,
  args: {
    accessibilityLabel: 'Guardian area',
    activeKey: 'dashboard',
    onChange: () => {},
    groups: [
      {
        key: 'day',
        label: 'Day to day',
        items: [
          { key: 'dashboard', label: 'Dashboard', iconName: 'layout-dashboard' },
          {
            key: 'queue',
            label: 'Confirmations',
            iconName: 'circle-check',
            count: 3,
            countLabel: 'waiting',
          },
        ],
      },
      {
        key: 'more',
        items: [{ key: 'settings', label: 'Settings', iconName: 'sliders-horizontal' }],
      },
    ],
  },
} satisfies Meta<typeof SideNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
